# Runbook de Despliegue y CI/CD (Deployment Runbook)

Este documento detalla los procedimientos de integración continua (CI), validación de calidad y despliegue automatizado en la plataforma **Vercel**.

---

## 1. Pipeline de CI/CD (GitHub Actions)

El proyecto cuenta con 4 flujos de trabajo automatizados en `.github/workflows/` y Dependabot:

1. **`ci-cd.yml` (CI Web Validation):**
   - Se ejecuta en cada `push` y `pull_request` sobre las ramas `dev` y `main`.
   - Ejecuta: `spec-integrity` (`spec:trace` + `doc:drift` directo con Node) y `validate` (`pnpm audit --prod --audit-level=high` ➔ `format:check` ➔ `lint` ➔ `type-check` ➔ `test` ➔ `build` ➔ `playwright` sobre build único).
2. **`codeql.yml` (CodeQL SAST):** Análisis estático de seguridad sobre JavaScript/TypeScript y Actions.
3. **`lighthouse.yml` (Lighthouse CI):** Auditoría programada semanal y manual contra `.lighthouserc.json` con umbrales obligatorios.
4. **Dependabot (`.github/dependabot.yml`):** Revisa semanalmente dependencias npm y GitHub Actions creando PRs hacia la rama `dev` asignados a `@TuMyXx93`.
5. **`deploy.yml` (Despliegue a Producción):**
   - Se ejecuta automáticamente tras cada merge exitoso en la rama `main`, pasando `VERCEL_TOKEN` mediante variables de entorno (`env:`).

---

## 2. Variables de Entorno Requeridas

Las siguientes variables de entorno deben estar configuradas en la consola de Vercel y en GitHub Secrets:

| Variable                    | Tipo          | Propósito                                                             |
| --------------------------- | ------------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`       | Producción    | URL canónica estable para metadata, sitemap, robots y OG Images.      |
| `VERCEL_URL`                | Preview       | URL asignada por Vercel para el entorno de despliegue.                |
| `VERCEL_TOKEN`              | GitHub Secret | Token de autenticación de CLI de Vercel para despliegue automatizado. |
| `VERCEL_ORG_ID`             | GitHub Secret | ID de la organización en Vercel.                                      |
| `VERCEL_PROJECT_ID`         | GitHub Secret | ID del proyecto en Vercel.                                            |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | Producción/CI | Origen HTTPS público del bucket Cloudflare R2 para galería e imagen.  |
| `R2_ACCOUNT_ID`             | Servidor      | Cuenta Cloudflare R2 (solo servidor, lectura).                        |
| `R2_BUCKET_NAME`            | Servidor      | Nombre del bucket Cloudflare R2 (`bucket-tumidev-assets`).            |
| `R2_ACCESS_KEY_ID`          | Servidor      | Access Key Read-Only S3 de R2.                                        |
| `R2_SECRET_ACCESS_KEY`      | Servidor      | Secret Key Read-Only S3 de R2.                                        |
| `RESEND_API_KEY`            | Servidor      | Clave API de Resend para envío de formulario `/api/contact`.          |
| `CONTACT_TO_EMAIL`          | Servidor      | Destinatario de mensajes del formulario de contacto.                  |
| `UPSTASH_REDIS_REST_URL`    | Servidor      | Endpoint REST opcional de Upstash Redis para rate limiting.           |
| `UPSTASH_REDIS_REST_TOKEN`  | Servidor      | Token REST opcional de Upstash Redis para rate limiting.              |

---

## 3. Despliegue Manual desde CLI (Vercel CLI)

Si se requiere realizar un despliegue manual o verificar un preview de producción:

```bash
# 1. Autenticarse en Vercel
pnpm exec vercel login

# 2. Descargar variables del entorno de producción
pnpm exec vercel pull --yes --environment=production

# 3. Compilar artefactos de producción localmente
pnpm exec vercel build --prod

# 4. Desplegar artefactos pre-compilados
pnpm exec vercel deploy --prebuilt --prod
```

---

## 4. Protección del endpoint de contacto

Aplica el procedimiento de [WAF_RUNBOOK.md](./WAF_RUNBOOK.md): observar
durante 24 horas y después publicar un límite de 10 solicitudes por IP cada
60 segundos para `POST /api/contact`. El challenge para tráfico automatizado
requiere revisión de falsos positivos. Registra cada cambio en el historial de
auditoría de Vercel.

## 5. Auditoría Post-Despliegue (Lighthouse)

Tras el despliegue a producción, se recomienda ejecutar la validación de Lighthouse CI:

```bash
pnpm exec lhci autorun
```

- **Rendimiento:** `>=0.8` (Objetivo `>0.9`)
- **Accesibilidad:** `>=0.9` (Estricto)
- **Mejores Prácticas:** `>=0.8`
- **SEO:** `>=0.8`
