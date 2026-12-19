# Especificación: Galería Dinámica Cloudflare R2 y Ficha Oficial Diccionario Cultural Misak

**ID:** `0002`  
**Estado:** `implemented`  
**Autor:** Tumidev  
**Fecha:** 2026-12-13

---

## 1. Contexto

El portafolio mantenía listas manuales de URLs por proyecto en `src/constants/index.ts`, lo que provocó enlaces rotos (ej. `1.home.webp` en lugar de `01.home.webp` en `projects/misak-dictionary/`) y obligaba a desplegar cambios de código cada vez que se suben, reemplazan o eliminan evidencias en Cloudflare R2 (`bucket-tumidev-assets`). Además, `public/sw.js` aplicaba `cacheFirst` perpetuo sobre `/_next/image`, `ProjectDetailModal.tsx` carecía de navegación ergonómica y accesible para 19+ capturas mixtas escritorio/móvil, y la ficha del proyecto "Diccionario Cultural Misak" no incluía su enlace oficial en producción ni paridad bilingüe (`es`/`en`).

## 2. Requisitos

| ID    | Requisito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Prioridad |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-01 | `src/constants/index.ts` declara únicamente `slug` y `r2Prefix` por proyecto (sin URLs manuales de imágenes); `src/app/[locale]/page.tsx` resuelve las galerías en servidor con ISR (`revalidate = 3600`).                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Must      |
| RF-02 | `src/lib/r2/gallery.ts` (`server-only`) lista objetos con `ListObjectsV2` (`aws4fetch` + `fast-xml-parser`) en una sola consulta `Prefix=projects/` con paginación acotada, `unstable_cache` (`revalidate: 3600`, tag `r2-gallery`), `?v=<shortEtag>` y encoding por segmento.                                                                                                                                                                                                                                                                                                                                                                                        | Must      |
| RF-03 | El parser aplica allowlist estricta de imágenes (`.webp`, `.avif`, `.png`, `.jpg`, `.jpeg`), excluye `.svg` y binarios de `media[]`, y expone `.apk` por separado en `downloadArtifact`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Must      |
| RF-04 | Zod valida `r2Prefix` (`/^projects\/[a-z0-9-]+\/$/`, bloqueando `..`, `%2e`, `\\`, `//`), verifica pertenencia de cada `Key` al prefijo y valida `NEXT_PUBLIC_R2_PUBLIC_URL` como `https:`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Must      |
| RF-05 | Las evidencias se ordenan con colación numérica natural (`numeric: true`), se clasifican en `desktop` o `mobile` (`movil*`, escritorio primero) y generan `alt`/`caption` bilingües (`es`/`en`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Must      |
| RF-06 | Ante ausencia de credenciales R2, timeout (4s), error HTTP, XML inválido o prefijo vacío (`projects/tumifact/`), el servicio degrada limpiamente sin romper SSR/build y registra logs sin PII ni secretos.                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Must      |
| RF-07 | `next.config.js` deriva `images.remotePatterns` (`port: ''`, `pathname: '/projects/**'` y `'/profile/**'`, `maximumRedirects: 0`, `minimumCacheTTL: 14400`) y CSP `img-src` desde `NEXT_PUBLIC_R2_PUBLIC_URL`, e incluye `https://va.vercel-scripts.com` en `script-src` para Vercel Analytics / Speed Insights; `public/sw.js` excluye `/_vercel/` del cacheo dinámico.                                                                                                                                                                                                                                                                                              | Must      |
| RF-08 | `public/sw.js` usa `Stale-While-Revalidate` con caché dedicada acotada (máx. 60 entradas) para `/_next/image` e imágenes sin `skipWaiting()` incondicional; `usePWA.ts` envía `SKIP_WAITING` a `registration.waiting`, limpia `controllerchange` y evita recargas en la primera visita.                                                                                                                                                                                                                                                                                                                                                                               | Must      |
| RF-09 | `ProjectDetailModal.tsx` soporta 19+ evidencias con filtros Todas/Escritorio/Móvil, `object-contain` sin recorte móvil, `loading="eager"` en imagen activa (`loading="lazy"` en miniaturas), controles `>= 44×44px`, contador `X / N`, tira horizontal de miniaturas con `.custom-scrollbar`, teclado (`ArrowLeft`/`ArrowRight`/`Home`/`End`/`Escape`), swipe protegido, Lightbox táctil opaco (`h-dvh`, barra inferior `Anterior`/`X / N`/`Siguiente`, tap en bordes, trampa `Tab`/`Shift+Tab`), fallback vacío, sin robo de foco ni skeleton bloqueado, control explícito Play/Pause opcional (WCAG 2.2 SC 2.2.2, SC 2.5.1, SC 2.5.8) y portal `z-[100]`/`z-[110]`. | Must      |
| RF-10 | Paridad bilingüe `es`/`en` completa en `Projects.tsx`, `ProjectDetailModal.tsx`, `Experience.tsx` (`EXPERIENCE_ITEMS`) y los 4 proyectos, con patrón Stretched Link en tarjetas (sin controles interactivos anidados), buscador etiquetado, filtros `aria-pressed` y rutas del CV en `About.tsx` parametrizadas con `NEXT_PUBLIC_R2_PUBLIC_URL` (`/CV/CV-WilsonTumina-ES.pdf` y `-EN.pdf`).                                                                                                                                                                                                                                                                           | Must      |
| RF-11 | El proyecto "Wamtɵrmarɵpik — Diccionario Cultural Misak" incluye `demo: 'https://misak-dictionary.pages.dev'`, `github: 'https://github.com/TuMyXx93/misak-dictionary-docs'`, `r2Prefix: 'projects/misak-dictionary/'`, copy limpio sin etiquetas crudas y tarjeta alineada en `EXPERIENCE_ITEMS` (`2025 - Presente` / `2025 - Present`).                                                                                                                                                                                                                                                                                                                             | Must      |

## 3. Criterios de aceptación

### RF-01

- **Given** un catálogo declarativo en `src/constants/index.ts` sin listas de URLs por imagen
- **When** Next.js renderiza `src/app/[locale]/page.tsx` con `revalidate = 3600`
- **Then** el Server Component resuelve las galerías R2 y las pasa por props a `<Projects />`

### RF-02

- **Given** credenciales R2 válidas en servidor y objetos bajo `projects/`
- **When** se invoca `getProjectsWithMedia`
- **Then** ejecuta una sola serie paginada de `ListObjectsV2` (`prefix=projects/`), cachea con `unstable_cache` y construye URLs con `encodeURIComponent` y `?v=<shortEtag>`

### RF-03

- **Given** objetos `.webp`, `.png`, `.svg` y `.apk` en un prefijo de proyecto
- **When** el servicio clasifica los objetos
- **Then** solo imágenes de la allowlist entran en `media[]`, `.svg` se ignora y `.apk` se expone en `downloadArtifact`

### RF-04

- **Given** un `r2Prefix` con `..`, `%2e`, `\\` o esquema no `https:` en `NEXT_PUBLIC_R2_PUBLIC_URL`
- **When** se valida la configuración
- **Then** el prefijo inválido es rechazado por Zod y la URL pública cae al origen `https:` seguro por defecto

### RF-05

- **Given** archivos mixtos escritorio (`01.home.webp`..`14.dashboard-dark.webp`) y móvil (`movil1.webp`..`movil5.webp`)
- **When** se ordenan y etiquetan
- **Then** escritorio aparece primero con orden numérico natural, móvil agrupado después, y cada ítem tiene `alt` y `caption` en `es` y `en`

### RF-06

- **Given** falta de credenciales R2, timeout de 4s, respuesta HTTP 500 o prefijo vacío (`projects/tumifact/`)
- **When** se resuelve la galería
- **Then** retorna `media: []` sin lanzar excepción ni exponer secretos en logs

### RF-07

- **Given** `NEXT_PUBLIC_R2_PUBLIC_URL` configurado en el entorno
- **When** Next.js carga `next.config.js`
- **Then** `cspHeader` incluye el origen R2 en `img-src` y `images.remotePatterns` restringe a `/projects/**` y `/profile/**` con `maximumRedirects: 0` y `minimumCacheTTL: 14400`

### RF-08

- **Given** un navegador con Service Worker activo
- **When** solicita `/_next/image` o actualiza a una nueva versión del SW
- **Then** `sw.js` aplica `Stale-While-Revalidate` con tope de 60 imágenes y `usePWA.ts` envía `SKIP_WAITING` a `registration.waiting` sin recargar en la primera instalación

### RF-09

- **Given** un proyecto con 19+ evidencias en `ProjectDetailModal`
- **When** el usuario navega con teclado, swipe, filtros Desktop/Móvil, miniaturas, activa opcionalmente Play/Pause o abre el Lightbox táctil en móvil/escritorio
- **Then** la galería responde sin recorte (`object-contain`), sin robo de foco ni skeleton bloqueado, con `loading="eager"` en imagen activa, controles táctiles `Anterior`/`Siguiente` y tap en bordes protegidos contra pinch-to-zoom, sin autoplay inicial forzado, y por encima de controles flotantes mediante portal (`z-[100]`/`z-[110]`)

### RF-10

- **Given** rutas `/es` y `/en`
- **When** se renderizan `Projects`, `ProjectDetailModal` y `About`
- **Then** todos los textos, `alt`, `aria-label` y enlaces del CV (`/CV/CV-WilsonTumina-ES.pdf` / `-EN.pdf`) están correctamente localizados e íntegros

### RF-11

- **Given** la tarjeta y modal de "Wamtɵrmarɵpik — Diccionario Cultural Misak"
- **When** se renderizan en `/es` y `/en`
- **Then** muestran el enlace `https://misak-dictionary.pages.dev`, `https://github.com/TuMyXx93/misak-dictionary-docs` y su descripción técnica bilingüe estable

## 4. Fuera de alcance

- `PROFILE_IMAGES` en `src/constants/index.ts`.
- Publicación de tarjeta de `TumiFact` en `PROJECTS` (solo se cubre carpeta vacía en tests unitarios).
- Migración Tailwind v4 `@theme`, `<html lang>` SSR dinámico y limpieza documental general (diferidos al PR 2).

## 5. Riesgos

| Riesgo                                                 | Impacto | Mitigación                                                                                                                                                    |
| ------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Límite de rate-limit en `*.r2.dev` en picos de tráfico | Medio   | Caché Next/Vercel (`minimumCacheTTL: 14400`), ISR `3600s` y parametrización vía `NEXT_PUBLIC_R2_PUBLIC_URL` para migrar a Custom Domain sin cambios de código |
| Credenciales R2 ausentes en CI o forks                 | Alto    | Degradación limpia a `media: []` y fallback visual elegante en tarjetas y modal                                                                               |
| Caché de imágenes obsoletas tras reemplazo en R2       | Medio   | Cache-busting `?v=<shortEtag>` + `Stale-While-Revalidate` en `sw.js`                                                                                          |

## 6. Contratos / Interfaces

```typescript
export interface LocalizedText {
  es: string;
  en: string;
}

export interface ProjectMediaAsset {
  key: string;
  url: string;
  fileName: string;
  viewport: 'desktop' | 'mobile';
  alt: LocalizedText;
  caption: LocalizedText;
  etag?: string;
}

export interface ProjectDownloadArtifact {
  key: string;
  url: string;
  fileName: string;
  sizeBytes?: number;
  extension: string;
}

export interface ProjectDefinition {
  id: number;
  slug: string;
  r2Prefix: string;
  title: LocalizedText;
  description: LocalizedText;
  architectureDetails?: LocalizedText;
  technologies: Technology[];
  github?: string;
  demo?: string;
  featured?: boolean;
  category: 'fullstack' | 'frontend' | 'backend' | 'ai' | 'mobile';
}

export interface ProjectWithMedia extends ProjectDefinition {
  media: ProjectMediaAsset[];
  downloadArtifact?: ProjectDownloadArtifact;
}
```

## 7. Trazabilidad

| Requisito | Test(s)                                                                                                                                     | Estado |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| RF-01     | `src/components/sections/__tests__/Projects.test.tsx`                                                                                       | ✅     |
| RF-02     | `src/lib/r2/__tests__/gallery.test.ts`                                                                                                      | ✅     |
| RF-03     | `src/lib/r2/__tests__/gallery.test.ts`                                                                                                      | ✅     |
| RF-04     | `src/lib/r2/__tests__/gallery.test.ts`                                                                                                      | ✅     |
| RF-05     | `src/lib/r2/__tests__/gallery.test.ts`                                                                                                      | ✅     |
| RF-06     | `src/lib/r2/__tests__/gallery.test.ts`                                                                                                      | ✅     |
| RF-07     | `e2e/smoke.spec.ts`                                                                                                                         | ✅     |
| RF-08     | `src/hooks/__tests__/usePWA.test.ts`                                                                                                        | ✅     |
| RF-09     | `src/components/sections/__tests__/ProjectDetailModal.test.tsx`, `e2e/smoke.spec.ts`                                                        | ✅     |
| RF-10     | `src/components/sections/__tests__/Projects.test.tsx`, `src/components/sections/__tests__/ProjectDetailModal.test.tsx`                      | ✅     |
| RF-11     | `src/components/sections/__tests__/Projects.test.tsx`, `src/components/sections/__tests__/ProjectDetailModal.test.tsx`, `e2e/smoke.spec.ts` | ✅     |

## 8. Notas de implementación

- `next.config.js` mantiene `r2Config` inline (CommonJS) sincronizado con la validación `https:` de `src/lib/r2/config.ts`.
- El cliente `aws4fetch` + `fast-xml-parser` se aísla con `import 'server-only'` en `src/lib/r2/gallery.ts`.
