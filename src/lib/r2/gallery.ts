import 'server-only';
import { AwsClient } from 'aws4fetch';
import { XMLParser } from 'fast-xml-parser';
import { unstable_cache } from 'next/cache';
import {
  ProjectDefinition,
  ProjectDownloadArtifact,
  ProjectMediaAsset,
  ProjectWithMedia,
} from '@/types';
import {
  buildR2PublicObjectUrl,
  getFileExtension,
  getR2PublicBaseUrl,
  isAllowedImageKey,
  isDownloadArtifactKey,
  isSafeObjectKeyForPrefix,
  r2PrefixSchema,
} from './config';
import {
  buildMediaLabels,
  classifyViewport,
  sortMediaAssets,
} from './captions';

export interface R2ListedObject {
  key: string;
  etag?: string;
  sizeBytes?: number;
}

const PROJECTS_ROOT_PREFIX = 'projects/';
const LIST_TIMEOUT_MS = 4000;
const MAX_LIST_PAGES = 10;
const MAX_KEYS_PER_PAGE = 1000;

const ACCOUNT_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const BUCKET_NAME_RE = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;

const xmlParser = new XMLParser({
  ignoreAttributes: true,
  ignoreDeclaration: true,
  ignorePiTags: true,
  parseTagValue: false,
  trimValues: true,
  maxNestedTags: 20,
  isArray: tagName => tagName === 'Contents',
});

interface XmlListBucketContentsItem {
  Key?: unknown;
  ETag?: unknown;
  Size?: unknown;
}

interface XmlListBucketResult {
  ListBucketResult?: {
    Contents?: XmlListBucketContentsItem[];
    IsTruncated?: unknown;
    NextContinuationToken?: unknown;
  };
}

function logGalleryEvent(
  level: 'info' | 'warn' | 'error',
  event: string,
  metadata: Record<string, string | number | boolean> = {}
) {
  console[level](
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      event,
      ...metadata,
    })
  );
}

function readR2Credentials() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';

  if (!accountId || !bucketName || !accessKeyId || !secretAccessKey) {
    return null;
  }

  if (!ACCOUNT_ID_RE.test(accountId) || !BUCKET_NAME_RE.test(bucketName)) {
    logGalleryEvent('warn', 'r2.gallery_invalid_config');
    return null;
  }

  return { accountId, bucketName, accessKeyId, secretAccessKey };
}

/**
 * Lists all objects under `projects/` in Cloudflare R2 using S3 ListObjectsV2.
 * Returns an empty array on missing credentials, timeouts, HTTP errors, or malformed XML.
 */
export async function listAllProjectObjects(): Promise<R2ListedObject[]> {
  const creds = readR2Credentials();
  if (!creds) {
    logGalleryEvent('info', 'r2.gallery_unconfigured');
    return [];
  }

  const client = new AwsClient({
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
    service: 's3',
    region: 'auto',
    retries: 1,
    initRetryMs: 50,
  });

  const collected: R2ListedObject[] = [];
  let continuationToken: string | undefined;

  for (let page = 0; page < MAX_LIST_PAGES; page++) {
    const url = new URL(
      `https://${creds.accountId}.r2.cloudflarestorage.com/${encodeURIComponent(creds.bucketName)}`
    );
    url.searchParams.set('list-type', '2');
    url.searchParams.set('prefix', PROJECTS_ROOT_PREFIX);
    url.searchParams.set('max-keys', String(MAX_KEYS_PER_PAGE));
    if (continuationToken) {
      url.searchParams.set('continuation-token', continuationToken);
    }

    try {
      const response = await client.fetch(url.toString(), {
        method: 'GET',
        signal: AbortSignal.timeout(LIST_TIMEOUT_MS),
      });

      if (!response.ok) {
        logGalleryEvent('warn', 'r2.gallery_http_error', {
          status: response.status,
          page,
        });
        return [];
      }

      const xmlText = await response.text();
      const parsed = xmlParser.parse(xmlText) as XmlListBucketResult;
      const result = parsed?.ListBucketResult;

      if (!result || typeof result !== 'object') {
        logGalleryEvent('warn', 'r2.gallery_invalid_xml', { page });
        return [];
      }

      const contents = Array.isArray(result.Contents) ? result.Contents : [];
      for (const item of contents) {
        if (typeof item?.Key !== 'string' || !item.Key) {
          continue;
        }
        const sizeNum =
          typeof item.Size === 'string' && /^\d+$/.test(item.Size)
            ? Number(item.Size)
            : undefined;
        collected.push({
          key: item.Key,
          etag: typeof item.ETag === 'string' ? item.ETag : undefined,
          sizeBytes: sizeNum,
        });
      }

      const isTruncated =
        result.IsTruncated === 'true' || result.IsTruncated === true;
      const nextToken =
        typeof result.NextContinuationToken === 'string'
          ? result.NextContinuationToken
          : undefined;

      if (!isTruncated || !nextToken) {
        break;
      }
      continuationToken = nextToken;
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      logGalleryEvent('warn', 'r2.gallery_fetch_failed', {
        errorName,
        page,
      });
      return [];
    }
  }

  return collected;
}

/**
 * Pure mapper that binds listed R2 objects to declarative project definitions.
 */
export function resolveProjectsMedia(
  definitions: ProjectDefinition[],
  objects: R2ListedObject[],
  publicBaseUrl?: string
): ProjectWithMedia[] {
  const baseUrl = publicBaseUrl ?? getR2PublicBaseUrl();

  return definitions.map(definition => {
    const prefixResult = r2PrefixSchema.safeParse(definition.r2Prefix);
    if (!prefixResult.success) {
      logGalleryEvent('warn', 'r2.gallery_invalid_prefix', {
        slug: definition.slug,
      });
      return {
        ...definition,
        media: [],
      };
    }

    const prefix = prefixResult.data;
    const rawMedia: ProjectMediaAsset[] = [];
    const artifacts: ProjectDownloadArtifact[] = [];

    for (const obj of objects) {
      if (!isSafeObjectKeyForPrefix(obj.key, prefix)) {
        continue;
      }

      const fileName = obj.key.slice(prefix.length);
      if (fileName.includes('/')) {
        // Ignore nested subdirectories under a project prefix unless flat
        continue;
      }

      if (isAllowedImageKey(obj.key)) {
        const viewport = classifyViewport(fileName);
        const { alt, caption } = buildMediaLabels(
          definition.slug,
          definition.title,
          fileName,
          viewport
        );
        rawMedia.push({
          key: obj.key,
          url: buildR2PublicObjectUrl(obj.key, obj.etag, baseUrl),
          fileName,
          viewport,
          alt,
          caption,
          etag: obj.etag,
        });
      } else if (isDownloadArtifactKey(obj.key)) {
        artifacts.push({
          key: obj.key,
          url: buildR2PublicObjectUrl(obj.key, undefined, baseUrl),
          fileName,
          sizeBytes: obj.sizeBytes,
          extension: getFileExtension(fileName),
        });
      }
    }

    const media = sortMediaAssets(rawMedia);
    const downloadArtifact = artifacts[0];

    return {
      ...definition,
      media,
      ...(downloadArtifact ? { downloadArtifact } : {}),
    };
  });
}

/**
 * Uncached server helper for listing and resolving project media from R2.
 */
export async function fetchProjectsWithMedia(
  definitions: ProjectDefinition[]
): Promise<ProjectWithMedia[]> {
  const objects = await listAllProjectObjects();
  return resolveProjectsMedia(definitions, objects);
}

const getCachedProjectObjects = unstable_cache(
  async () => listAllProjectObjects(),
  ['r2-projects-media'],
  {
    revalidate: 3600,
    tags: ['r2-gallery'],
  }
);

/**
 * Cached server entry point for resolving project media via Next.js ISR (`unstable_cache`).
 */
export async function getProjectsWithMedia(
  definitions: ProjectDefinition[]
): Promise<ProjectWithMedia[]> {
  try {
    const objects = await getCachedProjectObjects();
    return resolveProjectsMedia(definitions, objects);
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    logGalleryEvent('warn', 'r2.gallery_cache_fallback', { errorName });
    return resolveProjectsMedia(definitions, []);
  }
}
