import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ProjectDetailModal } from '@/components/sections/ProjectDetailModal';
import { I18nProvider } from '@/lib/i18n/useTranslation';
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';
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
    ...rest
  }: Record<string, unknown>) => rest;

  return {
    motion: {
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
    onLoad,
    onError,
    ...rest
  }: {
    src: string;
    alt: string;
    fill?: boolean;
    onLoad?: () => void;
    onError?: () => void;
    [key: string]: unknown;
  }) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} {...rest} />;
  },
}));

function buildMisakProject(withMedia = true): ProjectWithMedia {
  const desktopMedia = Array.from({ length: 14 }, (_, idx) => ({
    key: `projects/misak-dictionary/${String(idx + 1).padStart(2, '0')}.view.webp`,
    url: `https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/misak-dictionary/${idx + 1}.webp?v=abcd1234`,
    fileName: `${idx + 1}.view.webp`,
    viewport: 'desktop' as const,
    alt: {
      es: `Misak Desktop ES ${idx + 1}`,
      en: `Misak Desktop EN ${idx + 1}`,
    },
    caption: {
      es: `Escritorio ES ${idx + 1}`,
      en: `Desktop EN ${idx + 1}`,
    },
  }));

  const mobileMedia = Array.from({ length: 5 }, (_, idx) => ({
    key: `projects/misak-dictionary/movil${idx + 1}.webp`,
    url: `https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/projects/misak-dictionary/movil${idx + 1}.webp?v=abcd1234`,
    fileName: `movil${idx + 1}.webp`,
    viewport: 'mobile' as const,
    alt: {
      es: `Misak Movil ES ${idx + 1}`,
      en: `Misak Mobile EN ${idx + 1}`,
    },
    caption: {
      es: `Móvil ES ${idx + 1}`,
      en: `Mobile EN ${idx + 1}`,
    },
  }));

  return {
    id: 3,
    slug: 'misak-dictionary',
    r2Prefix: 'projects/misak-dictionary/',
    title: {
      es: 'Wamtɵrmarɵpik — Diccionario Cultural Misak',
      en: 'Wamtɵrmarɵpik — Misak Cultural Dictionary',
    },
    description: { es: 'Descripción ES', en: 'Description EN' },
    architectureDetails: { es: 'Arquitectura ES', en: 'Architecture EN' },
    technologies: [{ name: 'React 19 PWA', icon: 'react.svg' }],
    github: 'https://github.com/TuMyXx93/misak-dictionary-docs',
    demo: 'https://misak-dictionary.pages.dev',
    category: 'fullstack',
    media: withMedia ? [...desktopMedia, ...mobileMedia] : [],
  };
}

function renderModal(
  project: ProjectWithMedia | null,
  onClose = jest.fn(),
  locale: 'es' | 'en' = 'es'
) {
  return render(
    <I18nProvider initialLocale={locale}>
      <AccessibilityProvider>
        <ProjectDetailModal project={project} onClose={onClose} />
      </AccessibilityProvider>
    </I18nProvider>
  );
}

describe('ProjectDetailModal', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // spec:0002#RF-09 #RF-11
  it('renders 19 evidences with thumbnail strip, viewport filters, object-contain stage, and Misak live link', () => {
    renderModal(buildMisakProject(true));

    expect(screen.getByText('1 / 19')).toBeInTheDocument();
    expect(screen.getByAltText('Misak Desktop ES 1')).toHaveClass(
      'object-contain'
    );

    const thumbsRegion = screen.getByRole('region', {
      name: /miniaturas de evidencias/i,
    });
    const thumbButtons = thumbsRegion.querySelectorAll('button');
    expect(thumbButtons).toHaveLength(19);
    expect(thumbButtons[0]).toHaveAttribute('aria-current', 'true');

    // Filter Mobile (5 items)
    fireEvent.click(screen.getByRole('button', { name: 'Móvil (5)' }));
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    expect(screen.getByAltText('Misak Movil ES 1')).toBeInTheDocument();

    // Filter Desktop (14 items)
    fireEvent.click(screen.getByRole('button', { name: 'Escritorio (14)' }));
    expect(screen.getByText('1 / 14')).toBeInTheDocument();

    const demoLink = screen.getByRole('link', {
      name: /abrir demo en vivo de wamtɵrmarɵpik/i,
    });
    expect(demoLink).toHaveAttribute(
      'href',
      'https://misak-dictionary.pages.dev'
    );
  });

  // spec:0002#RF-09
  it('supports keyboard navigation, touch swipe, and does not auto-advance images', () => {
    const onClose = jest.fn();
    renderModal(buildMisakProject(true), onClose);

    // No autoplay after 10 seconds (WCAG 2.2 SC 2.2.2)
    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(screen.getByText('1 / 19')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('2 / 19')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('1 / 19')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'End' });
    expect(screen.getByText('19 / 19')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Home' });
    expect(screen.getByText('1 / 19')).toBeInTheDocument();

    // Touch swipe left -> next, swipe right -> prev
    const stage = screen
      .getByAltText('Misak Desktop ES 1')
      .closest('div')!.parentElement!;
    fireEvent.touchStart(stage, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 120 }] });
    expect(screen.getByText('2 / 19')).toBeInTheDocument();

    fireEvent.touchStart(stage, { touches: [{ clientX: 120 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 210 }] });
    expect(screen.getByText('1 / 19')).toBeInTheDocument();
  });

  // spec:0002#RF-09 #RF-10
  it('supports optional Play/Pause slideshow, pauses on manual interactions/close, and mounts above floating controls via portal', () => {
    const project = buildMisakProject(true);
    const onClose = jest.fn();
    const { rerender } = render(
      <I18nProvider initialLocale="es">
        <AccessibilityProvider>
          <div data-testid="app-wrapper">
            <ProjectDetailModal project={project} onClose={onClose} />
          </div>
        </AccessibilityProvider>
      </I18nProvider>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('z-[100]');
    expect(dialog.parentElement).toBe(document.body);
    expect(screen.getByTestId('app-wrapper')).toBeEmptyDOMElement();

    const playBtn = screen.getByRole('button', {
      name: /reproducir presentación automática/i,
    });
    expect(playBtn).toHaveAttribute('aria-pressed', 'false');

    // Start slideshow -> advances after 4s and 8s
    fireEvent.click(playBtn);
    const pauseBtn = screen.getByRole('button', {
      name: /pausar presentación automática/i,
    });
    expect(pauseBtn).toHaveAttribute('aria-pressed', 'true');

    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(screen.getByText('2 / 19')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(screen.getByText('3 / 19')).toBeInTheDocument();

    // Keyboard ArrowRight pauses slideshow immediately
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('4 / 19')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    ).toHaveAttribute('aria-pressed', 'false');

    // Restart slideshow then click thumbnail -> pauses automatically
    fireEvent.click(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    );
    fireEvent.click(screen.getByRole('button', { name: /ver evidencia 1:/i }));
    expect(screen.getByText('1 / 19')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    ).toHaveAttribute('aria-pressed', 'false');

    // Restart slideshow then change viewport filter -> pauses automatically
    fireEvent.click(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Móvil (5)' }));
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    ).toHaveAttribute('aria-pressed', 'false');

    // Restart slideshow then pause via button
    fireEvent.click(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: /pausar presentación automática/i,
      })
    );
    act(() => {
      jest.advanceTimersByTime(8000);
    });
    expect(screen.getByText('1 / 5')).toBeInTheDocument();

    // Close and reopen resets slideshow to paused
    fireEvent.click(
      screen.getByRole('button', {
        name: /reproducir presentación automática/i,
      })
    );
    rerender(
      <I18nProvider initialLocale="en">
        <AccessibilityProvider>
          <div data-testid="app-wrapper">
            <ProjectDetailModal project={null} onClose={onClose} />
          </div>
        </AccessibilityProvider>
      </I18nProvider>
    );
    rerender(
      <I18nProvider initialLocale="en">
        <AccessibilityProvider>
          <div data-testid="app-wrapper">
            <ProjectDetailModal project={project} onClose={onClose} />
          </div>
        </AccessibilityProvider>
      </I18nProvider>
    );
    expect(
      screen.getByRole('button', { name: /play automatic slideshow/i })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  // spec:0002#RF-09 #RF-10
  it('opens zoom lightbox with z-[110], closes zoom first on Escape before closing modal, and renders EN + empty fallback', () => {
    const onClose = jest.fn();
    renderModal(buildMisakProject(true), onClose, 'en');

    fireEvent.click(screen.getByRole('button', { name: /zoom image/i }));
    const zoomCloseBtn = screen.getByRole('button', {
      name: /close zoomed view/i,
    });
    expect(zoomCloseBtn).toBeInTheDocument();
    expect(zoomCloseBtn.closest('[role="dialog"]')).toHaveClass('z-[110]');

    // First Escape closes zoom only
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('button', { name: /close zoomed view/i })
    ).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Second Escape closes modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Empty media fallback
    renderModal(buildMisakProject(false), onClose, 'en');
    expect(
      screen.getByText(/screenshots for this project are being updated/i)
    ).toBeInTheDocument();
  });
});
