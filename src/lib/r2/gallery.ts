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

type R2GalleryDegradedReason =
  | 'missing-env'
  | 'invalid-config'
  | 'http-error'
  | 'invalid-xml'
  | 'timeout'
  | 'network-error'
  | 'empty-result';

class R2GalleryFetchError extends Error {
  readonly reason: R2GalleryDegradedReason;

  constructor(reason: R2GalleryDegradedReason) {
    super(`R2 gallery degraded: ${reason}`);
    this.name = 'R2GalleryFetchError';
    this.reason = reason;
  }
}

interface R2Credentials {
  accountId: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
}

type R2CredentialsCheck =
  | { ok: true; creds: R2Credentials }
  | { ok: false; reason: 'missing-env'; missingVars: string[] }
  | { ok: false; reason: 'invalid-config' };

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

function inspectR2Credentials(): R2CredentialsCheck {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';

  const missingVars: string[] = [];
  if (!accountId) missingVars.push('R2_ACCOUNT_ID');
  if (!bucketName) missingVars.push('R2_BUCKET_NAME');
  if (!accessKeyId) missingVars.push('R2_ACCESS_KEY_ID');
  if (!secretAccessKey) missingVars.push('R2_SECRET_ACCESS_KEY');

  if (missingVars.length > 0) {
    return { ok: false, reason: 'missing-env', missingVars };
  }

  if (!ACCOUNT_ID_RE.test(accountId) || !BUCKET_NAME_RE.test(bucketName)) {
    return { ok: false, reason: 'invalid-config' };
  }

  return {
    ok: true,
    creds: { accountId, bucketName, accessKeyId, secretAccessKey },
  };
}

/**
 * Strict S3 ListObjectsV2 loader used inside `unstable_cache`.
 * Throws `R2GalleryFetchError` on any degraded or empty condition so Next.js
 * never pins a broken response in the 1-hour ISR data cache.
 */
async function listAllProjectObjectsStrict(): Promise<R2ListedObject[]> {
  const check = inspectR2Credentials();
  if (!check.ok) {
    logGalleryEvent('warn', 'r2.gallery_degraded', {
      reason: check.reason,
      ...(check.reason === 'missing-env'
        ? { missingVars: check.missingVars.join(',') }
        : {}),
    });
    throw new R2GalleryFetchError(check.reason);
  }

  const { creds } = check;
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
        logGalleryEvent('warn', 'r2.gallery_degraded', {
          reason: 'http-error',
          status: response.status,
          page,
        });
        throw new R2GalleryFetchError('http-error');
      }

      const xmlText = await response.text();
      const parsed = xmlParser.parse(xmlText) as XmlListBucketResult;
      const result = parsed?.ListBucketResult;

      if (!result || typeof result !== 'object') {
        logGalleryEvent('warn', 'r2.gallery_degraded', {
          reason: 'invalid-xml',
          page,
        });
        throw new R2GalleryFetchError('invalid-xml');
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
      if (error instanceof R2GalleryFetchError) {
        throw error;
      }
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      const reason: R2GalleryDegradedReason =
        errorName === 'TimeoutError' || errorName === 'AbortError'
          ? 'timeout'
          : 'network-error';
      logGalleryEvent('warn', 'r2.gallery_degraded', {
        reason,
        errorName,
        page,
      });
      throw new R2GalleryFetchError(reason);
    }
  }

  if (collected.length === 0) {
    logGalleryEvent('warn', 'r2.gallery_degraded', {
      reason: 'empty-result',
    });
    throw new R2GalleryFetchError('empty-result');
  }

  return collected;
}

/**
 * Lists all objects under `projects/` in Cloudflare R2 using S3 ListObjectsV2.
 * Returns an empty array on missing credentials, timeouts, HTTP errors, invalid XML, or empty results.
 */
export async function listAllProjectObjects(): Promise<R2ListedObject[]> {
  try {
    return await listAllProjectObjectsStrict();
  } catch {
    return [];
  }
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
  async () => listAllProjectObjectsStrict(),
  ['r2-projects-media'],
  {
    revalidate: 3600,
    tags: ['r2-gallery'],
  }
);

/**
 * Cached server entry point for resolving project media via Next.js ISR (`unstable_cache`).
 * Never caches degraded/empty states and emits structured `console.warn` diagnostics.
 */
export async function getProjectsWithMedia(
  definitions: ProjectDefinition[]
): Promise<ProjectWithMedia[]> {
  const credCheck = inspectR2Credentials();
  if (!credCheck.ok) {
    logGalleryEvent('warn', 'r2.gallery_degraded', {
      reason: credCheck.reason,
      ...(credCheck.reason === 'missing-env'
        ? { missingVars: credCheck.missingVars.join(',') }
        : {}),
    });
    return resolveProjectsMedia(definitions, []);
  }

  try {
    const objects = await getCachedProjectObjects();
    return resolveProjectsMedia(definitions, objects);
  } catch (error) {
    if (!(error instanceof R2GalleryFetchError)) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      logGalleryEvent('warn', 'r2.gallery_cache_fallback', {
        reason: 'cache-error',
        errorName,
      });
    }
    return resolveProjectsMedia(definitions, []);
  }
}
