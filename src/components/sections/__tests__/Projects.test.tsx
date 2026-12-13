import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Projects } from '@/components/sections/Projects';
import { I18nProvider } from '@/lib/i18n/useTranslation';
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';
import { PROJECTS } from '@/constants';
import { ProjectWithMedia } from '@/types';

jest.mock('framer-motion', () => {
  const ReactActual = jest.requireActual('react');
  const stripMotionProps = ({
    initial,
    animate,
    exit,
    transition,
    whileHover,
    whileTap,
    layout,
    ...rest
  }: Record<string, unknown>) => rest;

  return {
    motion: {
      article: ReactActual.forwardRef(
        (props: Record<string, unknown>, ref: React.Ref<HTMLElement>) => (
          <article ref={ref} {...stripMotionProps(props)}>
            {props.children as React.ReactNode}
          </article>
        )
      ),
      div: ReactActual.forwardRef(
        (props: Record<string, unknown>, ref: React.Ref<HTMLDivElement>) => (
          <div ref={ref} {...stripMotionProps(props)}>
            {props.children as React.ReactNode}
          </div>
        )
      ),
      a: ReactActual.forwardRef(
        (props: Record<string, unknown>, ref: React.Ref<HTMLAnchorElement>) => (
          <a ref={ref} {...stripMotionProps(props)}>
            {props.children as React.ReactNode}
          </a>
        )
      ),
      button: ReactActual.forwardRef(
        (props: Record<string, unknown>, ref: React.Ref<HTMLButtonElement>) => (
          <button ref={ref} {...stripMotionProps(props)}>
            {props.children as React.ReactNode}
          </button>
        )
      ),
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => (
      <>{children}</>
    ),
  };
});

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({
    src,
    alt,
    fill,
    ...rest
  }: {
    src: string;
    alt: string;
    fill?: boolean;
    [key: string]: unknown;
  }) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} {...rest} />;
  },
}));

function buildMockProjects(): ProjectWithMedia[] {
  return PROJECTS.map(def => {
    if (def.slug === 'misak-dictionary') {
      return {
        ...def,
        media: Array.from({ length: 19 }, (_, idx) => ({
          key: `projects/misak-dictionary/${idx + 1}.webp`,
          url: `https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/misak-dictionary/${idx + 1}.webp?v=1234abcd`,
          fileName: idx < 14 ? `${idx + 1}.view.webp` : `movil${idx - 13}.webp`,
          viewport: idx < 14 ? 'desktop' : 'mobile',
          alt: {
            es: `Misak ES ${idx + 1}`,
            en: `Misak EN ${idx + 1}`,
          },
          caption: {
            es: `Captura ES ${idx + 1}`,
            en: `Screenshot EN ${idx + 1}`,
          },
        })),
      };
    }

    if (def.slug === 'tsatso-musik') {
      return {
        ...def,
        media: [],
        downloadArtifact: {
          key: 'projects/tsatso-musik/tsatsomusik-latest.apk',
          url: 'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/tsatso-musik/tsatsomusik-latest.apk',
          fileName: 'tsatsomusik-latest.apk',
          extension: '.apk',
        },
      };
    }

    return {
      ...def,
      media: [
        {
          key: `projects/${def.slug}/1.webp`,
          url: `https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/${def.slug}/1.webp`,
          fileName: '1.webp',
          viewport: 'desktop',
          alt: { es: `${def.title.es} 1`, en: `${def.title.en} 1` },
          caption: { es: 'Vista 1', en: 'View 1' },
        },
      ],
    };
  });
}

function renderProjects(
  locale: 'es' | 'en' = 'es',
  projects = buildMockProjects()
) {
  return render(
    <I18nProvider initialLocale={locale}>
      <AccessibilityProvider>
        <Projects projects={projects} />
      </AccessibilityProvider>
    </I18nProvider>
  );
}

describe('Projects section', () => {
  // spec:0002#RF-01 #RF-10 #RF-11
  it('renders all 4 projects in Spanish, displays 19 views badge and Misak production link', () => {
    renderProjects('es');

    expect(
      screen.getByText('Wamtɵrmarɵpik — Diccionario Cultural Misak')
    ).toBeInTheDocument();
    expect(screen.getByText('19 vistas')).toBeInTheDocument();
    expect(screen.getAllByText('1 vista')).toHaveLength(2);
    expect(
      screen.getByText('Vista previa disponible próximamente')
    ).toBeInTheDocument();

    const misakDemoLink = screen.getByRole('link', {
      name: /abrir demo en vivo de wamtɵrmarɵpik/i,
    });
    expect(misakDemoLink).toHaveAttribute(
      'href',
      'https://misak-dictionary.pages.dev'
    );

    const apkLink = screen.getByRole('link', {
      name: /descargar apk de tsatsɵ musik/i,
    });
    expect(apkLink).toHaveAttribute(
      'href',
      'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/tsatso-musik/tsatsomusik-latest.apk'
    );
  });

  // spec:0002#RF-10 #RF-11
  it('renders full English localization and supports category + search filtering', () => {
    renderProjects('en');

    expect(
      screen.getByText('Wamtɵrmarɵpik — Misak Cultural Dictionary')
    ).toBeInTheDocument();
    expect(screen.getByText('19 views')).toBeInTheDocument();

    const mobileBtn = screen.getByRole('button', { name: 'Mobile' });
    fireEvent.click(mobileBtn);
    expect(mobileBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Tsatsɵ Musik')).toBeInTheDocument();
    expect(
      screen.queryByText('Wamtɵrmarɵpik — Misak Cultural Dictionary')
    ).not.toBeInTheDocument();

    const allBtn = screen.getByRole('button', { name: 'All' });
    fireEvent.click(allBtn);

    const searchInput = screen.getByLabelText(
      /search projects by name or technology/i
    );
    fireEvent.change(searchInput, { target: { value: 'Namtrik' } });
    expect(
      screen.getByText('Wamtɵrmarɵpik — Misak Cultural Dictionary')
    ).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'nonexistent-xyz' } });
    expect(screen.getByRole('status')).toHaveTextContent(
      /no projects matched/i
    );
  });

  // spec:0002#RF-01 #RF-10
  it('opens ProjectDetailModal from Stretched Link Case Study button, keeps secondary links elevated above overlay, uses clean Misak copy, and falls back without props', () => {
    const { container } = renderProjects('es');

    const articles = container.querySelectorAll('article');
    expect(articles).toHaveLength(4);
    articles.forEach(article => {
      expect(article).toHaveClass('relative');
      expect(article).not.toHaveAttribute('role', 'button');
      expect(article.onclick).toBeNull();
    });

    const misakBtn = screen.getByRole('button', {
      name: /ver caso de estudio de wamtɵrmarɵpik/i,
    });
    expect(misakBtn).toHaveClass(
      'after:absolute',
      'after:inset-0',
      "after:content-['']"
    );

    const misakDemoLink = screen.getByRole('link', {
      name: /abrir demo en vivo de wamtɵrmarɵpik/i,
    });
    expect(misakDemoLink).toHaveClass('relative', 'z-10');

    const misakGithubLink = screen.getByRole('link', {
      name: /ver código fuente en github de wamtɵrmarɵpik/i,
    });
    expect(misakGithubLink).toHaveClass('relative', 'z-10');

    const apkLink = screen.getByRole('link', {
      name: /descargar apk de tsatsɵ musik/i,
    });
    expect(apkLink).toHaveClass('relative', 'z-10');

    const misakProject = PROJECTS.find(p => p.slug === 'misak-dictionary');
    expect(misakProject?.architectureDetails?.es).toContain(
      'visor multimedia nativo accesible'
    );
    expect(misakProject?.architectureDetails?.en).toContain(
      'accessible native media lightbox'
    );
    expect(misakProject?.architectureDetails?.es).not.toContain('<dialog>');
    expect(misakProject?.architectureDetails?.en).not.toContain('<dialog>');

    fireEvent.click(misakBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('1 / 19')).toBeInTheDocument();

    // Also verify default fallback without projects prop
    const { unmount } = render(
      <I18nProvider initialLocale="es">
        <AccessibilityProvider>
          <Projects />
        </AccessibilityProvider>
      </I18nProvider>
    );
    expect(
      screen.getAllByText('Vista previa disponible próximamente').length
    ).toBeGreaterThan(0);
    unmount();
  });
});
