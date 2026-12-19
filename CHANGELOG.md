# Changelog

Todos los cambios notables de este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/spec/v2.0.0.html).

## [Unreleased]

## [1.2.2] - 2026-12-19

### Changed

- Dependencias de producción actualizadas (`PR #59`): `next` `16.4.6 → 16.5.2`, `react` / `react-dom` `19.2.8 → 19.3.1`, `tailwindcss` / `@tailwindcss/postcss` `4.3.3 → 4.3.5`, `resend` `6.18.1 → 6.45.0`, `@upstash/ratelimit` `2.0.8 → 2.2.4`, `@upstash/redis` `1.38.4 → 1.41.1`, `@vercel/speed-insights` `2.0.0 → 2.1.1`.
- Dependencias de desarrollo actualizadas (`PR #60`): `jest` `30.4.2 → 30.5.2`, `jest-environment-jsdom` `30.4.1 → 30.5.2`, `eslint-config-next` `16.4.6 → 16.5.2`, `@playwright/test` `1.62.1 → 1.66.0`, `@axe-core/playwright` `4.12.1 → 4.14.1`, `@lhci/cli` `0.15.0 → 0.17.0`, `@testing-library/react` `16.3.2 → 16.3.3`, `@types/node` `24.13.3 → 24.19.5`, `@types/validator` `13.15.10 → 13.15.11`, `postcss` `8.5.26 → 8.5.35`, `prettier` `3.9.6 → 3.10.3`.
- GitHub Actions: `actions/upload-artifact` `6.0.0 → 7.0.2` (`PR #58`) y agrupación `github/codeql-action*` en `.github/dependabot.yml` (`PR #62`).

### Fixed

- Evitado `SIGPIPE` (`Broken pipe`) en el healthcheck manual `.github/workflows/deploy.yml` reemplazando tuberías `echo | grep -q` por _here-strings_ `grep -Fq ... <<<` (`PR #61`).
- Cumplimiento **WCAG 2.2 SC 2.5.3** (`label-content-name-mismatch`) en `src/components/common/LanguageSelector.tsx` usando texto visible `ES`/`EN` + `<span className="sr-only">` en botón disparador y opciones `role="option"`, con cobertura en `LanguageSelector.test.tsx` y `e2e/smoke.spec.ts` (`PR #62`).

### Security

- `github/codeql-action/init` y `github/codeql-action/analyze` actualizados conjuntamente a `v4.39.7` (SHA `536ab0cf61cdc964bbc218ac93b5274e7c297b2c`, mitigando `GHSA-r4rr-x8p7-qv2x`) en `.github/workflows/codeql.yml` (`PR #62`).

## [1.2.1] - 2026-12-19

### Changed

- Retirada la `devDependency` sin uso `vercel` en `package.json` (`-177` paquetes en `pnpm-lock.yaml`) y actualización de `docs/guides/DEPLOYMENT_RUNBOOK.md` y `docs/architecture/ARCHITECTURE.md` (`PR #54`).
- Eliminada la opción deprecada `baseUrl` en `tsconfig.json` para compatibilidad con TypeScript 7 (`PR #54`).
- Higiene de Dependabot y supply-chain: grupos de `.github/dependabot.yml` acotados a `minor`/`patch` (`open-pull-requests-limit: 8`, ignorando `semver-major` de `@types/node`) y `'@parcel/watcher': false` en `pnpm-workspace.yaml` (`PR #54`).
- Actualización de GitHub Actions en CI: `pnpm/action-setup` `5.0.0` → `6.1.1` (`PR #50`) y `actions/setup-node` `6.5.0` → `7.2.0` (`PR #51`).

### Fixed

- Eliminado el despliegue automático conflictivo `--prebuilt` en `.github/workflows/deploy.yml` (reemplazado por healthcheck manual de solo lectura vía `workflow_dispatch`), dejando a Vercel Git Integration como fuente única de despliegue con acceso a secretos R2 (`PR #54`).
- Blindaje de caché en `src/lib/r2/gallery.ts` (`R2GalleryFetchError`, `listAllProjectObjectsStrict()`, `inspectR2Credentials()`) para evitar que `unstable_cache` fije resultados degradados o vacíos durante `3600s`, emitiendo logs estructurados `console.warn` sin exponer secretos y con cobertura en `src/lib/r2/__tests__/gallery.test.ts` (`PR #54`, `[spec:0002 RF-02 RF-06]`).
- Migración de tests de servidor (`src/lib/r2/__tests__/gallery.test.ts` y `src/app/api/contact/__tests__/route.test.ts`) a `/** @jest-environment node */` con Web APIs nativas de Node 24+, retirando la dependencia fantasma `undici` y protegiendo mocks de navegador en `jest.setup.js` (`PR #54`).

## [1.2.0] - 2026-12-19

### Added

- **Galerías dinámicas desde Cloudflare R2 (`PR #47`, `[spec:0002]`, `ADR-0008`):**
  - Servicio server-side en `src/lib/r2/` (`aws4fetch` + `fast-xml-parser`) con `ListObjectsV2` paginado, caché `unstable_cache` (ISR `3600s`), validación Zod de `r2Prefix`, allowlist estricta de imágenes raster (excluyendo `.svg` y binarios), artefacto `.apk` separado, ordenamiento numérico natural, clasificación desktop/móvil y URLs versionadas con `?v=<shortEtag>`.
  - Ficha bilingüe (`es`/`en`) actualizada de **Wamtɵrmarɵpik — Diccionario Cultural Misak** con enlace de producción (`https://misak-dictionary.pages.dev`) y rutas PDF de CV desde `NEXT_PUBLIC_R2_PUBLIC_URL` (`/CV/CV-WilsonTumina-ES.pdf` y `-EN.pdf`).
  - Modal de galería accesible (`ProjectDetailModal.tsx`) para 19+ evidencias con tarjetas Stretched Link, filtros `Todas` / `Escritorio` / `Móvil`, tira de miniaturas, navegación por teclado y táctil, control Play/Pause opcional y Lightbox móvil táctil.
  - Ecosistema híbrido de agentes con adapter ligero `.agents/skills/portfolio-orchestrator/SKILL.md`, comando `.opencode/commands/converge.md` y checks 7 y 8 en `tools/check-doc-drift.mjs` (`PR #48`).
  - Multi-root layouts (`src/app/(default)/layout.tsx` y `src/app/[locale]/layout.tsx`) con `DocumentShell`, `experimental.globalNotFound`, `src/lib/site.ts` (`NEXT_PUBLIC_APP_URL`) e iconos PWA `192×192` y `512×512` en `public/icons/` (`PR #48`).
- **Integración de envío de correo en tiempo real (Fase 6A)**:
  - Instalado SDK oficial de `resend` (v6.18.1).
  - Conectado `/api/contact` con el servicio Resend (`resend.emails.send()`).
  - Creada plantilla de correo HTML responsive adaptada al sistema de diseño enterprise (`#0a1628` background, resplandor ámbar `#f59e0b`).
  - Configurado `replyTo` dinámico y variables de entorno `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_NAME`.

### Changed

- **Hardening de accesibilidad, UI, i18n, CSS y CI/CD (`PR #48`):**
  - Contraste WCAG 2.2 AA en `Button.tsx` (`submit`/`ghost`) y `Footer.tsx`; Hero LCP y jerarquía de encabezados (`<p>` antes de `<h1>` no vacío en SSR); `PWAInstallButton` reubicado; paridad `es`/`en` en navegación, componentes de accesibilidad, banners PWA, `/offline` y `/not-found`; navegación por teclado y cierre en desktop en `LanguageSelector`; validación cliente Zod (`contactSchema`) en `ContactForm`; `eslint-config-next/typescript` habilitado y `useTranslation.tsx` tipado sin `any`.
  - `AccessibilityContext.tsx`, `accessibility.css` y `ADR-0004` simplificados a preferencias OS (`matchMedia`) + live regions, eliminando código muerto de 4 cuadrantes; migración Tailwind v4 CSS-first (`@theme` + `@custom-variant dark` en `globals.css`), eliminación de `tailwind.config.js` y poda de CSS muerto en `hero.css`.
  - Unificado handle `@TuMyXx93` en `CODEOWNERS`, `dependabot.yml` (`target-branch: dev`), `CONTRIBUTING.md`, `.engramrc.json` (`syncEnabled: false`), `CHANGELOG.md` y runbooks; `VERCEL_TOKEN` movido a `env:` en `deploy.yml`, `spec-integrity` sin `pnpm install` en `ci-cd.yml` y eliminado `continue-on-error: true` en `lighthouse.yml`.
  - Limpieza de `jest.setup.js`, mock `onNavigate` y cobertura de teclado en `LanguageSelector.test.tsx`, y ampliación de `e2e/smoke.spec.ts` (`<html lang="es|en">`, `og:image`/`twitter:image`, iconos del manifest y `axe-core` en `/es`, `/en` y `360×800`).
- **Experiencia bilingüe y telemetría Vercel (`PR #47`):**
  - `EXPERIENCE_ITEMS` localizado (`es`/`en`) y actualizado con la entrada de **Diccionario Cultural Misak**; contraste mejorado en `Timeline.tsx`; migración de `@vercel/analytics/react` a `@vercel/analytics/next`.
- **Actualizaciones Major de dependencias**:
  - `framer-motion` a `13.0.0` (Unified Motion).
  - `zod` a `4.4.3` con migración de API en `src/app/api/contact/route.ts` (`result.error.issues`).
  - `@testing-library/jest-dom` a `7.0.0`.
- **Actualizaciones Patch y Minor**:
  - `next` y `eslint-config-next` a `16.3.0`.
  - `dompurify` a `3.4.13` e `isomorphic-dompurify` a `3.21.0`.
  - `@types/react` a `19.2.18` y `@types/react-dom` a `19.2.4`.
  - `vercel` CLI a `58.7.1`.
- **Optimización visual e infraestructura del Hero (Fase 5)**:
  - Círculos radar optimizados a un único elemento SVG concéntrico de 3 anillos en `ConcentricCircles.tsx` (~75% reducción de carga GPU).
  - Animación de rotación y pulso SVG 100% compositor-safe en `hero.css` con `contain: strict` y `will-change: transform`.
  - Efectos de ripple (`::before`) y acento inferior (`::after`) en `HorizontalNavigation.tsx` sin Javascript ni Framer Motion rAF loop.
  - Resplandor ambiental de logo en `CircularHero.tsx` con contenedor ámbar blur estático.

### Fixed

- **Hardening de SSR, PWA, foco y estabilidad (`PR #47` y `PR #48`):**
  - `public/sw.js` con caché `Stale-While-Revalidate` acotada para imágenes y bypass `/_vercel/`; `usePWA.ts` corregido para enviar `SKIP_WAITING` a `registration.waiting`.
  - Corrección de race condition de `localStorage` bajo React 19 StrictMode en `AccessibilityContext.tsx` (`hasLoadedPreferences`).
  - `opengraph-image/route.tsx` desacoplado de `request`/`searchParams` bajo `force-static`; separación `"any"` / `"maskable"` en `public/manifest.json`.
- **Migración de API Zod v4 en Contact API**: sustituida la propiedad obsoleta `result.error.errors` por `result.error.issues` en `src/app/api/contact/route.ts`.

### Security

- CSP y `images.remotePatterns` derivados dinámicamente desde `NEXT_PUBLIC_R2_PUBLIC_URL` + `https://va.vercel-scripts.com` en `next.config.js` (`PR #47`).
- `compiler.removeConsole` preserva `['error', 'warn']`; `rateLimiter.ts` sanitiza errores (`name`/`code`) sin volcar objetos SDK crudos; `/api/contact` prioriza `x-vercel-forwarded-for` y `x-real-ip` antes de `x-forwarded-for`; exclusión de `.avif` en `src/proxy.ts` (`PR #48`).

## [1.1.0] - 2026-07-30

### Added

- **Migración a pnpm v11.18.0**: sustituido `npm` por `pnpm` con configuración `.npmrc` enterprise (aislamiento de `node_modules`, lockfile v9.0).
- **Actualizaciones de dependencias de producción y desarrollo**: `next` a `16.2.12`, `react`/`react-dom` a `19.2.8`, `tailwindcss` a `4.3.3`, `framer-motion` a `12.43.0`, `dompurify` a `3.4.12`, `@playwright/test` a `1.62.1`, `jest` a `30.4.2`, `prettier` a `3.9.6`.
- **Aprobación de scripts de módulos nativos**: `pnpm approve-builds` configurado para `sharp@0.34.5`.
- **Sistema de colores enterprise progresivo** con degradación por profundidad (`deep-ocean`, `midnight-blue`, `twilight-navy`) y variables CSS semánticas.
- **Documento de investigación** `docs/RESEARCH_COLOR_SYSTEM.md` con verificación de accesibilidad WCAG 2.1 (ratios AAA/AA).
- **Integración Engram Cloud** en CI/CD para persistencia de memoria entre sesiones y máquinas.
- **Configuración de proyecto Engram** (`.engramrc.json`) con reglas de sesión, sync por hora y exclusiones.
- **Paleta extendida en Tailwind** (`deepOcean`, `midnightBlue`, `twilightNavy`, `amber.primary/light/dark`).
- **Nuevas claves de traducción** para `about`, `experience` y `skills` en `es` e `en`.

### Changed

- **BREAKING**: El tema visual ahora es **dark mode único y forzado** en `:root`; la alternancia claro/oscuro ha sido eliminada en favor de una identidad enterprise cohesiva. Todos los fondos de sección usan el sistema de degradación progresiva.
- `Section` ahora inyecta `section-content` automáticamente para unificar fondos.
- `CircularHero`, `Contact`, `Projects` migrados al nuevo sistema de color.
- `Experience` y `Skills` migrados de `bg-slate-*` hardcodeado a `glass-effect` del sistema enterprise.
- `About` internacionalizado con `useTranslation`.
- `glass-effect` consolidado en `globals.css`; eliminada duplicación del plugin de Tailwind.

### Fixed

- **E2E smoke test** (`e2e/smoke.spec.ts`): alineada expectativa de error de validación con el contrato real del API (`'Validation failed'`).

### Security

- `.gitignore` actualizado para excluir datos locales de Engram (`.engram/`, `*.engram`).

## [0.1.0] - 2024

### Added

- Proyecto base con Next.js 16, React 19, TypeScript 5.9, Tailwind CSS 4, Framer Motion 12.
- Sistema de i18n (es/en) con `useTranslation`.
- Secciones: Hero, About, Skills, Experience, Projects, Contact.
- API de contacto con validación Zod, rate limiting in-memory y sanitización DOMPurify.
- Tests unitarios (Jest 30) y E2E (Playwright).
- CSP, HSTS, X-Frame-Options y headers de seguridad en `next.config.js`.

[Unreleased]: https://github.com/TuMyXx93/portfolio/compare/v1.2.2...HEAD
[1.2.2]: https://github.com/TuMyXx93/portfolio/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/TuMyXx93/portfolio/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/TuMyXx93/portfolio/compare/v1.1.0...v1.2.0
