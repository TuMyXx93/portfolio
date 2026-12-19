const DEFAULT_SITE_URL = 'https://tumidev.com';

/**
 * Returns the canonical site origin from NEXT_PUBLIC_APP_URL, falling back safely.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) {
    return DEFAULT_SITE_URL;
  }

  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/**
 * Returns the canonical host (hostname[:port]) derived from getSiteUrl().
 */
export function getSiteHost(): string {
  return new URL(getSiteUrl()).host;
}
