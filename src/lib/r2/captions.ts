import { LocalizedText, MediaViewport, ProjectMediaAsset } from '@/types';

const naturalKeyCollator = new Intl.Collator('en', {
  numeric: true,
  sensitivity: 'base',
});

/**
 * Classifies an evidence screenshot as mobile or desktop from its filename.
 */
export function classifyViewport(fileName: string): MediaViewport {
  if (
    /^(?:\d+\.)?movil/i.test(fileName) ||
    /(?:^|[-_.])mobile(?=$|[-_.])/i.test(fileName)
  ) {
    return 'mobile';
  }
  return 'desktop';
}

/**
 * Orders desktop evidences before mobile evidences, using natural numeric ordering within each group.
 */
export function sortMediaAssets(
  assets: ProjectMediaAsset[]
): ProjectMediaAsset[] {
  return [...assets].sort((a, b) => {
    if (a.viewport !== b.viewport) {
      return a.viewport === 'desktop' ? -1 : 1;
    }
    return naturalKeyCollator.compare(a.fileName, b.fileName);
  });
}

const SLUG_LABELS: Record<string, Record<string, LocalizedText>> = {
  'misak-dictionary': {
    '01.home': {
      es: 'Portada principal y buscador territorial',
      en: 'Main homepage and territorial search',
    },
    '02.home': {
      es: 'Espiral de cosmovisión Misak de 6 campos semánticos',
      en: 'Misak cosmovision spiral across 6 semantic fields',
    },
    '03.cs1': {
      es: 'Campo semántico C1 — cabecera y contexto cultural',
      en: 'Semantic field C1 — header and cultural context',
    },
    '04.cs1': {
      es: 'Campo semántico C1 — exploración de subcampos',
      en: 'Semantic field C1 — subfield navigation',
    },
    '05.cs1-ss1': {
      es: 'Subcampo semántico C1.S1 — vista general',
      en: 'Semantic subfield C1.S1 — overview',
    },
    '06.cs1-ss1': {
      es: 'Subcampo semántico C1.S1 — microcampos asociados',
      en: 'Semantic subfield C1.S1 — related microfields',
    },
    '07.cs1-ss1-ms1': {
      es: 'Microcampo C1.S1.M1 — fichas léxicas y audio en Namtrik',
      en: 'Microfield C1.S1.M1 — lexical entries and Namtrik audio',
    },
    '08.cs': {
      es: 'Catálogo general de los 6 campos semánticos',
      en: 'General catalog of the 6 semantic fields',
    },
    '09.search': {
      es: 'Buscador global híbrido bilingüe Namtrik–Castellano',
      en: 'Hybrid bilingual Namtrik–Spanish global search',
    },
    '10.terminos': {
      es: 'Ficha léxica detallada con glosa y contexto',
      en: 'Detailed lexical entry with gloss and context',
    },
    '11.imagen': {
      es: 'Visor multimedia etnográfico accesible',
      en: 'Accessible ethnographic media lightbox',
    },
    '12.login': {
      es: 'Acceso seguro al panel editorial',
      en: 'Editorial dashboard secure login',
    },
    '13.dashboard-light': {
      es: 'Panel editorial RBAC en tema claro',
      en: 'RBAC editorial dashboard in light theme',
    },
    '14.dashboard-dark': {
      es: 'Panel editorial RBAC en tema oscuro',
      en: 'RBAC editorial dashboard in dark theme',
    },
    movil1: {
      es: 'Vista móvil — portada principal',
      en: 'Mobile view — main homepage',
    },
    movil2: {
      es: 'Vista móvil — espiral de cosmovisión Misak',
      en: 'Mobile view — Misak cosmovision spiral',
    },
    movil3: {
      es: 'Vista móvil — buscador global bilingüe',
      en: 'Mobile view — bilingual global search',
    },
    movil4: {
      es: 'Vista móvil — navegación por campos semánticos',
      en: 'Mobile view — semantic field navigation',
    },
    movil5: {
      es: 'Vista móvil — ficha léxica y audio',
      en: 'Mobile view — lexical entry and audio',
    },
  },
  portfolio: {
    '1.notebook': {
      es: 'Vista de escritorio en portátil',
      en: 'Laptop desktop view',
    },
    '2.movil': {
      es: 'Vista móvil responsiva',
      en: 'Responsive mobile view',
    },
  },
  'tsatso-musik': {
    '1.home': {
      es: 'Pantalla de inicio y selección de módulos',
      en: 'Home screen and learning module selection',
    },
    '4.activity4': {
      es: 'Módulo pedagógico interactivo 4',
      en: 'Interactive learning module 4',
    },
    '5.activity5': {
      es: 'Módulo pedagógico interactivo 5',
      en: 'Interactive learning module 5',
    },
    '6.activuty6': {
      es: 'Módulo pedagógico interactivo 6',
      en: 'Interactive learning module 6',
    },
    '6.activity6': {
      es: 'Módulo pedagógico interactivo 6',
      en: 'Interactive learning module 6',
    },
  },
  tumisuite: {
    '1.1.login-light': {
      es: 'Inicio de sesión — tema claro',
      en: 'Login screen — light theme',
    },
    '1.2.dashboard-light': {
      es: 'Tablero principal ERP/POS — tema claro',
      en: 'Main ERP/POS dashboard — light theme',
    },
    '1.movil-light': {
      es: 'Vista móvil — tema claro',
      en: 'Mobile view — light theme',
    },
    '2.1.login-dark': {
      es: 'Inicio de sesión — tema oscuro',
      en: 'Login screen — dark theme',
    },
    '2.2.dashboard-dark': {
      es: 'Tablero principal ERP/POS — tema oscuro',
      en: 'Main ERP/POS dashboard — dark theme',
    },
    '2.movil-dark': {
      es: 'Vista móvil — tema oscuro',
      en: 'Mobile view — dark theme',
    },
    '3.1.reports-light': {
      es: 'Módulo de reportes — tema claro',
      en: 'Reports module — light theme',
    },
    '3.2.reports-dark': {
      es: 'Módulo de reportes — tema oscuro',
      en: 'Reports module — dark theme',
    },
    '3.movil-dark-light': {
      es: 'Comparativa móvil tema claro y oscuro',
      en: 'Mobile light and dark theme comparison',
    },
    '4.1.reports-light': {
      es: 'Analítica de reportes — tema claro',
      en: 'Analytics reports — light theme',
    },
    '4.2.reports-dark': {
      es: 'Analítica de reportes — tema oscuro',
      en: 'Analytics reports — dark theme',
    },
  },
};

function humanizeFileBase(baseName: string): string {
  const withoutNumericPrefix = baseName.replace(/^\d+(?:\.\d+)*[._-]*/, '');
  const raw = withoutNumericPrefix || baseName;
  return raw.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Generates bilingual `alt` and `caption` strings for an R2 project image.
 */
export function buildMediaLabels(
  projectSlug: string,
  projectTitle: LocalizedText,
  fileName: string,
  viewport: MediaViewport
): { alt: LocalizedText; caption: LocalizedText } {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  const normalizedBase = baseName.toLowerCase();
  const known = SLUG_LABELS[projectSlug]?.[normalizedBase];

  if (known) {
    return {
      caption: known,
      alt: {
        es: `${projectTitle.es} — ${known.es}`,
        en: `${projectTitle.en} — ${known.en}`,
      },
    };
  }

  const label = humanizeFileBase(baseName) || fileName;
  const viewportLabelEs = viewport === 'mobile' ? 'Móvil' : 'Escritorio';
  const viewportLabelEn = viewport === 'mobile' ? 'Mobile' : 'Desktop';

  return {
    caption: {
      es: `${label} (${viewportLabelEs})`,
      en: `${label} (${viewportLabelEn})`,
    },
    alt: {
      es: `${projectTitle.es} — ${label} (${viewportLabelEs})`,
      en: `${projectTitle.en} — ${label} (${viewportLabelEn})`,
    },
  };
}
