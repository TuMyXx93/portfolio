# Política de Seguridad (Security Policy)

En **Portfolio Tumidev**, la seguridad y la protección de datos son prioridades fundamentales de nivel **Enterprise**. Este documento detalla nuestras políticas de mitigación de vulnerabilidades, protección contra ataques y el proceso de divulgación responsable.

---

## 1. Versiones Soportadas

Actualmente se proporciona soporte activo de seguridad a las siguientes versiones:

| Versión                        | Soportada | Estado de Mantenimiento             |
| ------------------------------ | --------- | ----------------------------------- |
| `v1.2.x` (Rama `dev` / `main`) | Sí        | Soporte activo y parches inmediatos |
| Versiones anteriores           | No        | Obsoletas                           |

---

## 2. Divulgación Responsable de Vulnerabilidades

Si descubres una vulnerabilidad de seguridad en este proyecto:

1. **NO abras un issue público** en GitHub.
2. Envía un correo electrónico privado a la dirección de seguridad o contacto oficial del repositorio.
3. Incluye en tu reporte:
   - Descripción técnica detallada del vector de ataque.
   - Pasos de reproducción o script de prueba de concepto (PoC).
   - Impacto estimado en la disponibilidad, confidencialidad o integridad del sistema.

Responderemos a la notificación en un plazo máximo de 48 horas y coordinaremos la emisión del parche de seguridad correspondiente.

---

## 3. Arquitectura de Seguridad Implementada

### A. Sanitización de Entradas (Input Sanitization)

- **Zod Schemas:** Todas las solicitudes entrantes al endpoint `/api/contact` son validadas estrictamente con el contrato compartido antes de su procesamiento.
- **Contextual output encoding:** Los datos se escapan antes de interpolarse en el HTML del correo; no se acepta HTML arbitrario.

### B. Limitación de Tasa (Rate Limiting)

- **Perímetro (Vercel WAF):** Limita `POST /api/contact` a 10 solicitudes por IP cada 60 segundos y aplica challenge al tráfico automatizado.
- **Aplicación (`src/lib/security/rateLimiter.ts`):** Sliding-window de 5 solicitudes por IP cada 60 segundos vía Upstash Redis (cuando está configurado) con fallback automático en memoria por instancia.

### C. Cabeceras HTTP de Seguridad (Security Headers)

Configuradas en `next.config.js`:

- **Content-Security-Policy (CSP):** Restringe las fuentes permitidas para scripts (`'self'`, `https://va.vercel-scripts.com`), conexiones (`https://vitals.vercel-insights.com`) e imágenes (`'self'`, `data:`, `blob:` y el origen HTTPS validado de `NEXT_PUBLIC_R2_PUBLIC_URL`). La galería R2 aplica allowlist estricta de formatos raster (excluyendo `.svg` y binarios).
- **Strict-Transport-Security (HSTS):** Fuerza conexiones HTTPS con `max-age=63072000` e `includeSubDomains`.
- **X-Frame-Options:** Establecido en `DENY` para evitar ataques de _Clickjacking_.
- **X-Content-Type-Options:** `nosniff` para evitar ataques de Mime Sniffing.
- **Permissions-Policy:** Bloqueo explícito de características de hardware como cámara, micrófono y geolocalización.

### D. Zero PII & Structured Logging

- Extracción segura de IP cliente priorizando `x-vercel-forwarded-for` y `x-real-ip` antes de `x-forwarded-for`.
- Los registradores del servidor y del rate limiter sanitizan mensajes (`name`/`code`) y no exponen IP, email, destinatario, asunto, mensaje ni objetos crudos del proveedor.
- Las respuestas de error son genéricas y llevan un identificador de correlación solo en los logs internos.
