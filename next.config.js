/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';

const DEFAULT_R2_PUBLIC_URL =
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev';

function resolveR2PublicConfig() {
  const raw = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim();
  const fallback = new URL(DEFAULT_R2_PUBLIC_URL);

  if (!raw) {
    return { origin: fallback.origin, hostname: fallback.hostname };
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !parsed.hostname) {
      return { origin: fallback.origin, hostname: fallback.hostname };
    }
    return { origin: parsed.origin, hostname: parsed.hostname };
  } catch {
    return { origin: fallback.origin, hostname: fallback.hostname };
  }
}

const r2Config = resolveR2PublicConfig();

const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com${isDev ? " 'unsafe-eval'" : ''};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: ${r2Config.origin};
    connect-src 'self' https://vitals.vercel-insights.com;
    font-src 'self';
    media-src 'self';
    manifest-src 'self';
    worker-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
`.replace(/\n/g, '');

const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  experimental: {
    globalNotFound: true,
  },
  turbopack: {
    root: __dirname,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 14400,
    maximumRedirects: 0,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: r2Config.hostname,
        port: '',
        pathname: '/projects/**',
      },
      {
        protocol: 'https',
        hostname: r2Config.hostname,
        port: '',
        pathname: '/profile/**',
      },
    ],
  },
  compress: true,
  compiler: {
    removeConsole: {
      exclude: ['error', 'warn'],
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: cspHeader,
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Content-Type',
            value: 'application/javascript; charset=utf-8',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      {
        source: '/manifest.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
