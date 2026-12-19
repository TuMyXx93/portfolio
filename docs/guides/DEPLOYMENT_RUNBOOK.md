# Runbook de Despliegue y CI/CD (Deployment Runbook)

Este documento detalla los procedimientos de integración continua (CI), validación de calidad y despliegue nativo en **Vercel**.

---

## 1. Pipeline de Despliegue y CI/CD

**Fuente única de despliegue:** **Vercel Git Integration** compila y despliega automáticamente los entornos **Preview** (PRs) y **Production** (`main`) con acceso completo a las variables `Secret` configuradas en Vercel (incluidas credenciales Read-Only de Cloudflare R2). GitHub Actions **no** realiza despliegues `--prebuilt`.

El proyecto cuenta con 4 flujos de trabajo en `.github/workflows/` y Dependabot:

1. **`ci-cd.yml` (CI Web Validation):**
   - Se ejecuta en cada `push` y `pull_request` sobre las ramas `dev` y `main`.
   - Ejecuta: `spec-integrity` (`spec:trace` + `doc:drift` directo con Node) y `validate` (`pnpm audit --prod --audit-level=high` ➔ `format:check` ➔ `lint` ➔ `type-check` ➔ `test` ➔ `build` ➔ `playwright` sobre build único).
2. **`codeql.yml` (CodeQL SAST):** Análisis estático de seguridad sobre JavaScript/TypeScript y Actions.
3. **`lighthouse.yml` (Lighthouse CI):** Auditoría programada semanal y manual contra `.lighthouserc.json` con umbrales obligatorios.
4. **Dependabot (`.github/dependabot.yml`):** Revisa semanalmente dependencias npm y GitHub Actions creando PRs hacia la rama `dev` asignados a `@TuMyXx93`, separando actualizaciones `minor`/`patch` agrupadas de saltos `major` individuales.
5. **`deploy.yml` (Verify Production Deployment):**
   - Flujo manual (`workflow_dispatch`) de solo lectura para ejecutar un healthcheck HTTP/SSR/CSP sobre producción (`/es`, `/en`, `/api/contact`, `/manifest.json`, `/opengraph-image`) sin sobrescribir ni desplegar artefactos.

---

## 2. Variables de Entorno Requeridas

Las siguientes variables deben configurarse directamente en **Vercel** (`Production`, `Preview` y `Development` según aplique). Ya **no** se requieren `VERCEL_TOKEN`, `VERCEL_ORG_ID` ni `VERCEL_PROJECT_ID` en GitHub Secrets para despliegues automáticos.

| Variable                    | Tipo          | Propósito                                                            |
| --------------------------- | ------------- | -------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`       | Producción    | URL canónica estable para metadata, sitemap, robots y OG Images.     |
| `VERCEL_URL`                | Preview       | URL asignada automáticamente por Vercel al entorno de despliegue.    |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | Producción/CI | Origen HTTPS público del bucket Cloudflare R2 para galería e imagen. |
| `R2_ACCOUNT_ID`             | Servidor      | Cuenta Cloudflare R2 (solo servidor, lectura).                       |
| `R2_BUCKET_NAME`            | Servidor      | Nombre del bucket Cloudflare R2 (`bucket-tumidev-assets`).           |
| `R2_ACCESS_KEY_ID`          | Servidor      | Access Key Read-Only S3 de R2 (`Secret` en Vercel).                  |
| `R2_SECRET_ACCESS_KEY`      | Servidor      | Secret Key Read-Only S3 de R2 (`Secret` en Vercel).                  |
| `RESEND_API_KEY`            | Servidor      | Clave API de Resend para envío de formulario `/api/contact`.         |
| `CONTACT_TO_EMAIL`          | Servidor      | Destinatario de mensajes del formulario de contacto.                 |
| `UPSTASH_REDIS_REST_URL`    | Servidor      | Endpoint REST opcional de Upstash Redis para rate limiting.          |
| `UPSTASH_REDIS_REST_TOKEN`  | Servidor      | Token REST opcional de Upstash Redis para rate limiting.             |

---

## 3. Inspección Manual desde CLI (Vercel CLI)

`vercel` no se mantiene como `devDependency` local (evita advertencias en el build de Vercel y PRs innecesarios de Dependabot). Para inspección puntual o diagnóstico de logs:

```bash
# 1. Autenticarse en Vercel
pnpm dlx vercel login

# 2. Inspeccionar deployments y logs recientes
pnpm dlx vercel ls
pnpm dlx vercel inspect <deployment-url-o-id> --logs
```

> **Advertencia:** No sobrescribas Producción con `vercel deploy --prebuilt --prod` ejecutado desde CI o máquinas locales sin las variables `Secret` de Vercel (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`), ya que los resultados prerenderizados quedarían sin evidencias de galería.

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
