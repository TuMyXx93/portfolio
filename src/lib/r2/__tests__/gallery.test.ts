import type { ProjectDefinition } from '@/types';
import {
  buildR2PublicObjectUrl,
  getR2PublicBaseUrl,
  parseHttpsPublicUrl,
  r2PrefixSchema,
} from '@/lib/r2/config';

/* eslint-disable @typescript-eslint/no-require-imports */
const { webcrypto } = require('node:crypto');
const { TextDecoder, TextEncoder } = require('node:util');
const { ReadableStream, TransformStream } = require('node:stream/web');
const { MessageChannel, MessagePort } = require('node:worker_threads');
Object.assign(globalThis, {
  TextDecoder,
  TextEncoder,
  ReadableStream,
  TransformStream,
  MessageChannel,
  MessagePort,
});
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true,
  });
}
const {
  Request: UndiciRequest,
  Response: UndiciResponse,
  Headers: UndiciHeaders,
} = require('undici');
Object.assign(globalThis, {
  Request: UndiciRequest,
  Response: UndiciResponse,
  Headers: UndiciHeaders,
});

const mockCacheStore = new Map<string, Promise<unknown>>();

jest.mock('next/cache', () => ({
  unstable_cache: (
    fn: (...args: unknown[]) => Promise<unknown>,
    keyParts?: string[]
  ) => {
    const cacheKey = (keyParts ?? ['default']).join(':');
    return async (...args: unknown[]) => {
      if (mockCacheStore.has(cacheKey)) {
        return mockCacheStore.get(cacheKey);
      }
      const promise = fn(...args);
      mockCacheStore.set(cacheKey, promise);
      try {
        return await promise;
      } catch (err) {
        mockCacheStore.delete(cacheKey);
        throw err;
      }
    };
  },
}));

const {
  fetchProjectsWithMedia,
  getProjectsWithMedia,
  listAllProjectObjects,
  resolveProjectsMedia,
} = require('@/lib/r2/gallery') as typeof import('@/lib/r2/gallery');
/* eslint-enable @typescript-eslint/no-require-imports */

const sampleDefinitions: ProjectDefinition[] = [
  {
    id: 1,
    slug: 'misak-dictionary',
    r2Prefix: 'projects/misak-dictionary/',
    title: {
      es: 'Wamtɵrmarɵpik — Diccionario Cultural Misak',
      en: 'Wamtɵrmarɵpik — Misak Cultural Dictionary',
    },
    description: { es: 'Desc ES', en: 'Desc EN' },
    technologies: [],
    category: 'fullstack',
    demo: 'https://misak-dictionary.pages.dev',
  },
  {
    id: 2,
    slug: 'tsatso-musik',
    r2Prefix: 'projects/tsatso-musik/',
    title: { es: 'Tsatsɵ Musik', en: 'Tsatsɵ Musik' },
    description: { es: 'Desc ES', en: 'Desc EN' },
    technologies: [],
    category: 'mobile',
  },
  {
    id: 3,
    slug: 'tumisuite',
    r2Prefix: 'projects/tumisuite/',
    title: { es: 'TumiSuite', en: 'TumiSuite' },
    description: { es: 'Desc ES', en: 'Desc EN' },
    technologies: [],
    category: 'fullstack',
  },
  {
    id: 4,
    slug: 'tumifact',
    r2Prefix: 'projects/tumifact/',
    title: { es: 'TumiFact', en: 'TumiFact' },
    description: { es: 'Desc ES', en: 'Desc EN' },
    technologies: [],
    category: 'fullstack',
  },
];

describe('R2 dynamic gallery service', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    mockCacheStore.clear();
    process.env = {
      ...originalEnv,
      R2_ACCOUNT_ID: 'acct_12345678',
      R2_BUCKET_NAME: 'bucket-tumidev-assets',
      R2_ACCESS_KEY_ID: 'access-key-secret-value',
      R2_SECRET_ACCESS_KEY: 'super-secret-r2-key-value',
      NEXT_PUBLIC_R2_PUBLIC_URL:
        'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev',
    };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  // spec:0002#RF-02
  it('lists all objects via a single ListObjectsV2 flow with pagination and ETag cache-busting', async () => {
    const page1Xml = `<?xml version="1.0" encoding="UTF-8"?>
      <ListBucketResult>
        <Name>bucket-tumidev-assets</Name>
        <Prefix>projects/</Prefix>
        <IsTruncated>true</IsTruncated>
        <NextContinuationToken>token-page-2</NextContinuationToken>
        <Contents>
          <Key>projects/misak-dictionary/movil2.webp</Key>
          <ETag>"aa11bb22cc33dd44"</ETag>
          <Size>12000</Size>
        </Contents>
        <Contents>
          <Key>projects/misak-dictionary/01.home.webp</Key>
          <ETag>"1122334455667788"</ETag>
          <Size>45000</Size>
        </Contents>
      </ListBucketResult>`;

    const page2Xml = `<?xml version="1.0" encoding="UTF-8"?>
      <ListBucketResult>
        <Name>bucket-tumidev-assets</Name>
        <Prefix>projects/</Prefix>
        <IsTruncated>false</IsTruncated>
        <Contents>
          <Key>projects/tsatso-musik/tsatsomusik - latest.apk</Key>
          <ETag>"9988776655443322"</ETag>
          <Size>276561920</Size>
        </Contents>
      </ListBucketResult>`;

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(new Response(page1Xml, { status: 200 }))
      .mockResolvedValueOnce(new Response(page2Xml, { status: 200 }));
    global.fetch = fetchMock as unknown as typeof fetch;

    const projects = await getProjectsWithMedia(sampleDefinitions);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstUrl = new URL((fetchMock.mock.calls[0][0] as Request).url);
    expect(firstUrl.searchParams.get('list-type')).toBe('2');
    expect(firstUrl.searchParams.get('prefix')).toBe('projects/');

    const secondUrl = new URL((fetchMock.mock.calls[1][0] as Request).url);
    expect(secondUrl.searchParams.get('continuation-token')).toBe(
      'token-page-2'
    );

    const misak = projects.find(p => p.slug === 'misak-dictionary');
    expect(misak?.media).toHaveLength(2);
    expect(misak?.media[0].url).toBe(
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/misak-dictionary/01.home.webp?v=11223344'
    );
    expect(misak?.media[1].url).toBe(
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/misak-dictionary/movil2.webp?v=aa11bb22'
    );

    const tsatso = projects.find(p => p.slug === 'tsatso-musik');
    expect(tsatso?.media).toHaveLength(0);
    expect(tsatso?.downloadArtifact?.url).toBe(
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/tsatso-musik/tsatsomusik%20-%20latest.apk'
    );
    expect(tsatso?.downloadArtifact?.sizeBytes).toBe(276561920);
  });

  // spec:0002#RF-03
  it('enforces strict image allowlist, blocks svg/binaries from media, and isolates apk downloadArtifact', () => {
    const resolved = resolveProjectsMedia(
      [sampleDefinitions[1]],
      [
        { key: 'projects/tsatso-musik/', etag: '"00000000"' },
        { key: 'projects/tsatso-musik/.DS_Store', etag: '"11111111"' },
        { key: 'projects/tsatso-musik/evil.svg', etag: '"22222222"' },
        { key: 'projects/tsatso-musik/readme.txt', etag: '"33333333"' },
        { key: 'projects/tsatso-musik/1.home.webp', etag: '"44444444"' },
        { key: 'projects/tsatso-musik/2.screen.AVIF', etag: '"55555555"' },
        { key: 'projects/tsatso-musik/3.icon.png', etag: '"66666666"' },
        { key: 'projects/tsatso-musik/4.photo.jpg', etag: '"77777777"' },
        { key: 'projects/tsatso-musik/5.photo.jpeg', etag: '"88888888"' },
        {
          key: 'projects/tsatso-musik/tsatsomusik-latest.apk',
          etag: '"99999999"',
          sizeBytes: 1024,
        },
      ]
    );

    const tsatso = resolved[0];
    expect(tsatso.media.map(m => m.fileName)).toEqual([
      '1.home.webp',
      '2.screen.AVIF',
      '3.icon.png',
      '4.photo.jpg',
      '5.photo.jpeg',
    ]);
    expect(tsatso.downloadArtifact).toMatchObject({
      fileName: 'tsatsomusik-latest.apk',
      extension: '.apk',
      sizeBytes: 1024,
    });
  });

  // spec:0002#RF-04
  it('rejects path traversal in r2Prefix, unsafe object keys, and non-https public URLs', () => {
    expect(r2PrefixSchema.safeParse('projects/misak-dictionary/').success).toBe(
      true
    );
    expect(r2PrefixSchema.safeParse('../secrets/').success).toBe(false);
    expect(r2PrefixSchema.safeParse('projects/foo/../bar/').success).toBe(
      false
    );
    expect(r2PrefixSchema.safeParse('projects/%2e%2e/').success).toBe(false);
    expect(r2PrefixSchema.safeParse('projects\\foo\\').success).toBe(false);
    expect(r2PrefixSchema.safeParse('projects/foo//').success).toBe(false);
    expect(
      r2PrefixSchema.safeParse('https://evil.com/projects/a/').success
    ).toBe(false);

    expect(parseHttpsPublicUrl('http://insecure.r2.dev')).toBe(
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev'
    );
    expect(parseHttpsPublicUrl('not-a-url')).toBe(
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev'
    );
    expect(parseHttpsPublicUrl('https://assets.tumidev.com/')).toBe(
      'https://assets.tumidev.com'
    );

    process.env.NEXT_PUBLIC_R2_PUBLIC_URL = 'https://assets.tumidev.com/';
    expect(getR2PublicBaseUrl()).toBe('https://assets.tumidev.com');

    const badDef: ProjectDefinition = {
      ...sampleDefinitions[0],
      r2Prefix: 'projects/../evil/',
    };
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const resolved = resolveProjectsMedia(
      [badDef, sampleDefinitions[0]],
      [
        { key: 'projects/misak-dictionary/../secret.webp' },
        { key: 'projects/misak-dictionary/%2e%2e/secret.webp' },
        { key: 'projects/misak-dictionary/nested/sub.webp' },
        { key: 'projects/misak-dictionary/01.home.webp' },
      ]
    );
    expect(resolved[0].media).toEqual([]);
    expect(resolved[1].media.map(m => m.fileName)).toEqual(['01.home.webp']);
    expect(warnSpy).toHaveBeenCalled();

    expect(buildR2PublicObjectUrl('projects/a/1.webp', undefined)).toBe(
      'https://assets.tumidev.com/projects/a/1.webp'
    );
  });

  // spec:0002#RF-05
  it('sorts numerically, places desktop before mobile, and generates bilingual alt/caption labels', () => {
    const resolved = resolveProjectsMedia(
      [sampleDefinitions[2]],
      [
        { key: 'projects/tumisuite/2.movil-dark.webp', etag: '"a"' },
        { key: 'projects/tumisuite/10.extra-view.webp', etag: '"b"' },
        { key: 'projects/tumisuite/2.1.login-dark.webp', etag: '"c"' },
        { key: 'projects/tumisuite/1.1.login-light.webp', etag: '"d"' },
        { key: 'projects/tumisuite/1.movil-light.webp', etag: '"e"' },
      ]
    );

    const media = resolved[0].media;
    expect(media.map(m => m.fileName)).toEqual([
      '1.1.login-light.webp',
      '2.1.login-dark.webp',
      '10.extra-view.webp',
      '1.movil-light.webp',
      '2.movil-dark.webp',
    ]);
    expect(media[0].viewport).toBe('desktop');
    expect(media[3].viewport).toBe('mobile');
    expect(media[0].alt.es).toContain('TumiSuite');
    expect(media[0].alt.en).toContain('Login screen');
    expect(media[2].caption.es).toContain('extra view (Escritorio)');
    expect(media[2].caption.en).toContain('extra view (Desktop)');
  });

  // spec:0002#RF-06
  it('degrades gracefully on missing credentials, HTTP errors, timeouts, invalid XML, and empty folders', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    // 1. Missing credentials (must warn with missing-env, never info)
    delete process.env.R2_SECRET_ACCESS_KEY;
    const unconfigured = await fetchProjectsWithMedia(sampleDefinitions);
    expect(unconfigured.every(p => p.media.length === 0)).toBe(true);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"missing-env"')
    );
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('R2_SECRET_ACCESS_KEY')
    );

    // 2. HTTP 500 error (must never leak secrets in logs)
    process.env.R2_SECRET_ACCESS_KEY = 'super-secret-r2-key-value';
    global.fetch = jest
      .fn()
      .mockResolvedValue(
        new Response('Internal Error', { status: 500 })
      ) as unknown as typeof fetch;
    const httpErrProjects = await fetchProjectsWithMedia(sampleDefinitions);
    expect(httpErrProjects.every(p => p.media.length === 0)).toBe(true);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"http-error"')
    );

    // 3. Network timeout / abort
    global.fetch = jest
      .fn()
      .mockRejectedValue(
        Object.assign(new Error('Aborted'), { name: 'TimeoutError' })
      ) as unknown as typeof fetch;
    expect(await listAllProjectObjects()).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"timeout"')
    );

    // 4. Malformed XML
    global.fetch = jest
      .fn()
      .mockResolvedValue(
        new Response('<NotListBucketResult />', { status: 200 })
      ) as unknown as typeof fetch;
    expect(await listAllProjectObjects()).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"invalid-xml"')
    );

    const allWarnLogs = warnSpy.mock.calls
      .map(c => JSON.stringify(c))
      .join(' ');
    expect(allWarnLogs).not.toContain('super-secret-r2-key-value');
    expect(allWarnLogs).not.toContain('access-key-secret-value');

    // 5. Empty folder (projects/tumifact/)
    const tumifactOnly = resolveProjectsMedia(
      [sampleDefinitions[3]],
      [{ key: 'projects/misak-dictionary/01.home.webp' }]
    );
    expect(tumifactOnly[0].media).toEqual([]);
  });

  // spec:0002#RF-02 #RF-06
  it('never caches missing-env, http-error, timeout, or empty-result states and caches healthy results', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const validXml = `<?xml version="1.0" encoding="UTF-8"?>
      <ListBucketResult>
        <Name>bucket-tumidev-assets</Name>
        <Prefix>projects/</Prefix>
        <IsTruncated>false</IsTruncated>
        <Contents>
          <Key>projects/misak-dictionary/01.home.webp</Key>
          <ETag>"1122334455667788"</ETag>
          <Size>45000</Size>
        </Contents>
      </ListBucketResult>`;
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
      <ListBucketResult>
        <Name>bucket-tumidev-assets</Name>
        <Prefix>projects/</Prefix>
        <IsTruncated>false</IsTruncated>
      </ListBucketResult>`;

    // 1. Missing env skips cache and recovers immediately once env is restored
    delete process.env.R2_ACCESS_KEY_ID;
    const missingEnvProjects = await getProjectsWithMedia(sampleDefinitions);
    expect(missingEnvProjects.every(p => p.media.length === 0)).toBe(true);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"missing-env"')
    );
    process.env.R2_ACCESS_KEY_ID = 'access-key-secret-value';

    // 2. Transient HTTP 500 (use persistent mock so aws4fetch retry receives 500 too)
    global.fetch = jest
      .fn()
      .mockImplementation(
        async () => new Response('Server Error', { status: 500 })
      ) as unknown as typeof fetch;
    const afterHttpError = await getProjectsWithMedia(sampleDefinitions);
    expect(afterHttpError.every(p => p.media.length === 0)).toBe(true);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"http-error"')
    );

    // 3. Transient timeout must NOT be cached
    global.fetch = jest
      .fn()
      .mockRejectedValue(
        Object.assign(new Error('Aborted'), { name: 'TimeoutError' })
      ) as unknown as typeof fetch;
    const afterTimeout = await getProjectsWithMedia(sampleDefinitions);
    expect(afterTimeout.every(p => p.media.length === 0)).toBe(true);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"timeout"')
    );

    // 4. Empty root listing must NOT be cached
    global.fetch = jest
      .fn()
      .mockImplementation(
        async () => new Response(emptyXml, { status: 200 })
      ) as unknown as typeof fetch;
    const afterEmpty = await getProjectsWithMedia(sampleDefinitions);
    expect(afterEmpty.every(p => p.media.length === 0)).toBe(true);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"reason":"empty-result"')
    );

    // 5. Recovery loads real objects and caches them for subsequent calls
    const healthyFetch = jest
      .fn()
      .mockResolvedValueOnce(new Response(validXml, { status: 200 }));
    global.fetch = healthyFetch as unknown as typeof fetch;
    const recovered = await getProjectsWithMedia(sampleDefinitions);
    expect(
      recovered.find(p => p.slug === 'misak-dictionary')?.media
    ).toHaveLength(1);
    const cachedSecondRead = await getProjectsWithMedia(sampleDefinitions);
    expect(
      cachedSecondRead.find(p => p.slug === 'misak-dictionary')?.media
    ).toHaveLength(1);
    expect(healthyFetch).toHaveBeenCalledTimes(1);
  });
});
