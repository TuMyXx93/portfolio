# Arquitectura del Sistema (System Architecture Overview)

Este documento describe la arquitectura técnica, los componentes y los patrones de diseño aplicados en **Portfolio Tumidev**, alineados con las prácticas Enterprise de 2026.

---

## 1. Visión General del Sistema (C4 Model - Nivel 2: Contenedores)

```mermaid
graph TD
    User["👤 Usuario / Navegador Web"] -->|HTTPS| VercelEdge["🌐 Vercel Edge Network (CDN)"]
    VercelEdge -->|App Router SSR/ISR| NextServer["⚡ Next.js 16 App Router Server"]
    NextServer -->|ListObjectsV2 S3 SigV4| CloudflareR2["☁️ Cloudflare R2 (bucket-tumidev-assets)"]

    subgraph ClientLayer ["Capa de Cliente (React 19)"]
        UIComponents["🎨 UI Tailwind 4 CSS-first + Motion 13"]
        AccessSystem["♿ Contexto OS-Driven WCAG 2.2 (LiveRegions)"]
        I18nEngine["🌐 Motor de Internacionalización (es/en)"]
    end

    subgraph ServerLayer ["Capa de Servidor (Next.js Node)"]
        R2Service["🖼️ Servicio Galería R2 (unstable_cache ISR 3600s)"]
        APIContact["🛡️ Endpoint /api/contact"]
        RateLimiter["⏱️ Control de Tasa (Vercel WAF + Upstash Redis / In-Memory)"]
        ZodValidator["🔍 Validador Zod + Escape HTML"]
    end

    NextServer --> ClientLayer
    NextServer --> ServerLayer
    APIContact --> RateLimiter --> ZodValidator
```

---

## 2. Principios de Arquitectura

1. **Multi-Root Layouts y SSR Localizado:** Los grupos `src/app/(default)/` y `src/app/[locale]/` comparten `DocumentShell` y emiten `<html lang="es">` o `<html lang="en">` directamente en SSR junto con metadatos OpenGraph/Twitter y URL canónica resuelta mediante `src/lib/site.ts` (`NEXT_PUBLIC_APP_URL`).
2. **Strict Modular Boundaries:** Los componentes UI no realizan mutaciones globales directas. El estado compartido se maneja a través de Contexts (`AccessibilityContext` orientado a `matchMedia` del SO + regiones `aria-live`, e `I18nContext`).
3. **Media Dinámica Server-Side (ADR-0008):** `src/lib/r2/` consulta Cloudflare R2 en servidor (`aws4fetch` + `fast-xml-parser`) con `unstable_cache` (revalidación 3600s), validando prefijos con Zod y filtrando estrictamente imágenes raster. Nunca cachea respuestas degradadas o vacías ante falta de credenciales o errores transitorios (`console.warn` estructurado con `reason`).
4. **Despliegue Nativo (Single Source of Truth):** Vercel Git Integration compila y despliega Preview PRs y Production (`main`) con acceso completo a los `Secret` de entorno; `.github/workflows/deploy.yml` solo ejecuta verificaciones manuales de solo lectura (`workflow_dispatch`).
5. **Defense in Depth (Seguridad en Capas):**
   - Validación compartida (`contactSchema` Zod) en cliente y servidor.
   - Priorización de cabeceras proxy confiables (`x-vercel-forwarded-for`, `x-real-ip`) antes de `x-forwarded-for`.
   - Escape contextual HTML y cabeceras HTTP estrictas (CSP, HSTS, X-Frame-Options).

---

## 3. Estructura de Capas de Código (`src/`)

- **`src/app/`**: Multi-root layouts `(default)` y `[locale]`, `global-not-found.tsx`, `/api/contact`, `sitemap.ts`, `robots.ts`, `opengraph-image/route.tsx`.
- **`src/components/`**: UI reutilizable (`common/`), layout (`layout/`), Hero (`hero/`), secciones (`sections/`), contacto (`contact/`), regiones vivas (`accessibility/`).
- **`src/contexts/`**: `AccessibilityContext` (preferencias OS + anuncios SR sin UI heredada).
- **`src/hooks/`**: Custom hooks (`usePWA.ts`, probados con Jest).
- **`src/lib/`**: Integración R2 (`r2/`), i18n (`i18n/`), rate limiter (`security/`), esquema de contacto (`contact/`), URL canónica (`site.ts`).
- **`src/types/`**: Contratos de datos TypeScript unificados.
