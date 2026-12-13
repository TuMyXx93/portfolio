# ADR-0008: Carga Dinámica de Medios de Proyectos con Cloudflare R2 (API S3) e ISR

## Status

Accepted — 2026-12-13

## Contexto

Los activos multimedia de los proyectos del portafolio residen en el bucket público `bucket-tumidev-assets` de Cloudflare R2, pero R2 no expone listado de directorios a través de URLs públicas (`*.r2.dev` o Custom Domain). Mantener listas manuales de URLs en `src/constants/index.ts` generó enlaces rotos (`1.home.webp` vs `01.home.webp`), desincronización al añadir o reemplazar capturas y exposición directa de nombres de archivos binarios.

Se evaluaron dos arquitecturas compatibles con el hosting actual en Vercel (Next.js 16 App Router):

1. **API S3-compatible de Cloudflare R2 (`ListObjectsV2`) en Server-Side Next.js + ISR (`revalidate = 3600`):** una sola llamada paginada por prefijo `projects/` firmada con `aws4fetch` y parseada con `fast-xml-parser`, cacheada con `unstable_cache` y versionada por `?v=<shortEtag>`.
2. **Cloudflare Worker independiente con R2 Binding (`BUCKET.list()`):** un microservicio separado que expone un manifiesto JSON cacheado en el edge de Cloudflare.

## Decisión

Se adopta la **Opción 1: consulta `ListObjectsV2` Server-Side en Next.js con `aws4fetch` + `fast-xml-parser` + ISR (`revalidate = 3600`) + `unstable_cache`**.

### Razones técnicas

- **Despliegue unificado:** 100% compatible con `.github/workflows/deploy.yml` en Vercel sin añadir Wrangler, pipelines paralelos ni superficie HTTP pública de listado.
- **Costo operativo nulo en R2:** una sola petición `ListObjectsV2` (`Prefix=projects/`) cada hora (~720–1.440 ops Clase A/mes) representa menos del `0.15%` de la cuota gratuita mensual de Cloudflare R2 (`1.000.000` ops Clase A/mes), mientras que `caches.default` en un Worker no opera en `*.workers.dev` sin Custom Domain.
- **Seguridad y menor privilegio:** usa un R2 API Token con permisos **Object Read-Only** acotados a `bucket-tumidev-assets` exclusivamente en variables de servidor (`R2_*`), validación Zod de prefijos contra path traversal, allowlist estricta de imágenes (excluyendo `.svg` y binarios como `.apk`), `maximumRedirects: 0` en `next.config.js`, y degradación limpia ante falta de credenciales en CI/CD.
- **Invalidación automática e independencia de dominio:** cada imagen añade `?v=<shortEtag>` y las URLs públicas se derivan exclusivamente de `NEXT_PUBLIC_R2_PUBLIC_URL`, permitiendo migrar de `*.r2.dev` a un Custom Domain en el futuro cambiando únicamente esa variable de entorno.

## Consecuencias

### Positivas

- Añadir, reemplazar o eliminar capturas en `projects/<slug>/` en R2 se refleja automáticamente en el portafolio al expirar la ventana ISR sin modificar ni redesplegar código.
- Cero waterfalls en el cliente: `[locale]/page.tsx` entrega el HTML hidratado con las galerías ya resueltas.
- Separación segura entre evidencias visuales (`media[]`) y binarios descargables (`downloadArtifact`, como `.apk`).

### Negativas / Mitigaciones

- `*.r2.dev` tiene límites de tasa de Cloudflare para producción; se mitiga con `minimumCacheTTL: 14400`, ISR, `Stale-While-Revalidate` acotado en `public/sw.js` y la migración prevista a Custom Domain vía `NEXT_PUBLIC_R2_PUBLIC_URL`.
- Requiere 4 variables `R2_*` en Vercel; si faltan (ej. en GitHub Actions CI), el servicio degrada limpiamente devolviendo listas vacías sin fallar el build.
