# ADR 0004: Sistema de Accesibilidad WCAG 2.2 (OS-Driven + Live Regions)

- **Estado:** Aprobado (Actualizado tras poda de UI heredada)
- **Fecha:** 2026-12-13 (original: 2026-04-28)
- **Autor:** Frontend & Accessibility Architecture

## Contexto

Garantizar la inclusión de usuarios con diversas capacidades respetando **WCAG 2.2 Nivel AA**, eliminando controles visuales obsoletos (antiguo menú de 4 cuadrantes) que no tenían interfaz activa pero dejaban código muerto e inconsistencias de hidratación/almacenamiento.

## Decisión

Mantener un sistema ligero y nativo alineado con las preferencias del sistema operativo (`AccessibilityContext` + `src/styles/accessibility.css`):

1. **Preferencias del sistema (`matchMedia`) y persistencia segura:** Detección y suscripción activa a `prefers-reduced-motion` y `prefers-contrast` respetando el orden de hidratación bajo React 19 StrictMode.
2. **Anuncios dinámicos (`LiveRegion` / `announceToScreenReader`):** Regiones ARIA `polite` y `assertive` para lectores de pantalla al navegar, enviar formularios o cambiar evidencias en el modal.
3. **Semántica y foco nativo:** Enlace `SkipToContent`, foco visible `:focus-visible`, trampa circular de foco en diálogos (`ProjectDetailModal`, lightbox) y soporte para `@media (forced-colors: active)`.

## Consecuencias

### Positivas

- Reducción significativa de superficie CSS y JS sin código muerto.
- Cero sobrescritura de `localStorage` bajo React 19 StrictMode.
- Cobertura verificada en Jest y Playwright con `axe-core` (ES/EN y viewport móvil `360×800`).
