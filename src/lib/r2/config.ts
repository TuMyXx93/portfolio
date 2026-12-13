import { z } from 'zod';

export const DEFAULT_R2_PUBLIC_URL =
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev';

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  '.webp',
  '.avif',
  '.png',
  '.jpg',
  '.jpeg',
]);

export const DOWNLOAD_ARTIFACT_EXTENSIONS = new Set(['.apk']);

const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

/**
 * Validates project R2 prefixes (`projects/<slug>/`) against path traversal
 * and unsafe characters.
 */
export const r2PrefixSchema = z
  .string()
  .trim()
  .regex(
    /^projects\/[a-z0-9-]+\/$/,
    'r2Prefix must match projects/<slug>/ using lowercase alphanumeric or hyphens'
  )
  .refine(
    value =>
      !value.includes('..') &&
      !value.includes('\\') &&
      !value.includes('//') &&
      !value.toLowerCase().includes('%2e') &&
      !value.toLowerCase().includes('%2f') &&
      !CONTROL_CHARS_RE.test(value),
    'r2Prefix contains forbidden path traversal or control characters'
  );

/**
 * Validates that a public R2 base URL uses HTTPS and normalizes it without a trailing slash.
 * Falls back to DEFAULT_R2_PUBLIC_URL when unset or invalid.
 */
export function parseHttpsPublicUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return DEFAULT_R2_PUBLIC_URL;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname) {
      return DEFAULT_R2_PUBLIC_URL;
    }
    const cleanPath =
      parsed.pathname && parsed.pathname !== '/'
        ? parsed.pathname.replace(/\/+$/, '')
        : '';
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return DEFAULT_R2_PUBLIC_URL;
  }
}

export function getR2PublicBaseUrl(): string {
  return parseHttpsPublicUrl(process.env.NEXT_PUBLIC_R2_PUBLIC_URL);
}

/**
 * Extracts a lowercase file extension including the leading dot, or empty string.
 */
export function getFileExtension(fileName: string): string {
  const cleanName = fileName.split('/').pop() || fileName;
  const lastDot = cleanName.lastIndexOf('.');
  if (lastDot <= 0) {
    return '';
  }
  return cleanName.slice(lastDot).toLowerCase();
}

/**
 * Checks that an object key belongs strictly to `prefix` without path traversal
 * or hidden/directory markers.
 */
export function isSafeObjectKeyForPrefix(key: string, prefix: string): boolean {
  if (!key || !key.startsWith(prefix) || key.length <= prefix.length) {
    return false;
  }
  if (key.endsWith('/')) {
    return false;
  }

  const lower = key.toLowerCase();
  if (
    key.includes('..') ||
    key.includes('\\') ||
    lower.includes('%2e') ||
    lower.includes('%5c') ||
    CONTROL_CHARS_RE.test(key)
  ) {
    return false;
  }

  const segments = key.split('/');
  if (segments.some(seg => seg === '' || seg === '.' || seg === '..')) {
    return false;
  }

  const fileName = segments[segments.length - 1];
  if (!fileName || fileName.startsWith('.')) {
    return false;
  }

  return true;
}

export function isAllowedImageKey(key: string): boolean {
  const ext = getFileExtension(key);
  return ALLOWED_IMAGE_EXTENSIONS.has(ext);
}

export function isDownloadArtifactKey(key: string): boolean {
  const ext = getFileExtension(key);
  return DOWNLOAD_ARTIFACT_EXTENSIONS.has(ext);
}

/**
 * Encodes each path segment of an R2 object key safely for URLs.
 */
export function encodeR2ObjectKey(key: string): string {
  return key
    .split('/')
    .filter(Boolean)
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

/**
 * Builds a public HTTPS URL for an R2 object, appending `?v=<shortEtag>` when provided.
 */
export function buildR2PublicObjectUrl(
  key: string,
  etag?: string,
  baseUrl?: string
): string {
  const safeBase = parseHttpsPublicUrl(
    baseUrl ?? process.env.NEXT_PUBLIC_R2_PUBLIC_URL
  );
  const encodedKey = encodeR2ObjectKey(key);
  const shortEtag = etag?.replace(/[^a-fA-F0-9]/g, '').slice(0, 8);

  if (shortEtag) {
    return `${safeBase}/${encodedKey}?v=${shortEtag}`;
  }
  return `${safeBase}/${encodedKey}`;
}
