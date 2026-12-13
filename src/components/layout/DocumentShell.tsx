import React from 'react';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import '@/app/globals.css';
import '@/styles/accessibility.css';
import '@/styles/hero.css';
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';
import { Locale } from '@/lib/i18n/config';
import { getSiteUrl } from '@/lib/site';

// Use system fonts as fallback to avoid Google Fonts API dependency
const inter = {
  className: 'font-sans',
};

export function buildBaseMetadata(): Metadata {
  const siteUrl = getSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: 'TumiDev | Portfolio Profesional',
    description:
      'Portfolio profesional de TumiDev - Desarrollador Full Stack especializado en React, Next.js, TypeScript y tecnologías modernas de desarrollo web',
    keywords: [
      'desarrollo web',
      'frontend',
      'backend',
      'Next.js',
      'React',
      'TypeScript',
      'full stack',
      'TumiDev',
    ],
    authors: [{ name: 'TumiDev', url: siteUrl }],
    creator: 'TumiDev',
    publisher: 'TumiDev',
    robots: 'index, follow',
    alternates: {
      canonical: siteUrl,
    },
    manifest: '/manifest.json',
    icons: {
      icon: [
        { url: '/images/logo.png', type: 'image/png', sizes: '200x200' },
        { url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' },
        { url: '/icons/icon-512.png', type: 'image/png', sizes: '512x512' },
      ],
      apple: [
        { url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' },
      ],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: 'TumiDev Portfolio',
    },
    formatDetection: {
      telephone: false,
    },
    openGraph: {
      title: 'TumiDev | Portfolio Profesional',
      description:
        'Portfolio profesional de TumiDev mostrando proyectos y habilidades en desarrollo web full stack',
      url: siteUrl,
      siteName: 'TumiDev Portfolio',
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: 'TumiDev Portfolio',
        },
      ],
      locale: 'es_ES',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'TumiDev | Portfolio Profesional',
      description:
        'Portfolio profesional de TumiDev - Desarrollador Full Stack',
      images: ['/opengraph-image'],
      creator: '@tumidev',
    },
  };
}

function ThemeAndAccessibilityScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            try {
              // Accessibility preferences initialization only.
              // The project is dark-mode-only (enterprise design system),
              // so we do NOT toggle the 'dark' class here to avoid hydration
              // mismatches between server-rendered and client-rendered HTML.
              var accessibilityPrefs = JSON.parse(localStorage.getItem('accessibility-preferences') || '{}');

              // Apply accessibility classes
              if (accessibilityPrefs.highContrast) document.documentElement.classList.add('high-contrast');
              if (accessibilityPrefs.reducedMotion) document.documentElement.classList.add('reduced-motion');
              if (accessibilityPrefs.focusVisible) document.documentElement.classList.add('focus-visible');
              if (accessibilityPrefs.keyboardNavigation) document.documentElement.classList.add('keyboard-navigation');
              if (accessibilityPrefs.readingMode) document.documentElement.classList.add('reading-mode');
              if (accessibilityPrefs.reducedComplexity) document.documentElement.classList.add('reduced-complexity');
              if (accessibilityPrefs.enhancedFocus) document.documentElement.classList.add('enhanced-focus');
              if (accessibilityPrefs.fontSize) document.documentElement.classList.add('font-size-' + accessibilityPrefs.fontSize);
              if (accessibilityPrefs.colorBlindMode && accessibilityPrefs.colorBlindMode !== 'none') {
                document.documentElement.classList.add('color-blind-' + accessibilityPrefs.colorBlindMode);
              }
            } catch (e) {}
          })();
        `,
      }}
    />
  );
}

interface DocumentShellProps {
  lang: Locale;
  children: React.ReactNode;
}

/**
 * Shared HTML document shell allowing each root layout group to emit the
 * active SSR language attribute while preserving fonts, analytics and styles.
 */
export function DocumentShell({
  lang,
  children,
}: DocumentShellProps): React.JSX.Element {
  return (
    <html lang={lang} className="scroll-smooth dark" suppressHydrationWarning>
      {/* App Router root shells manage document <head> directly (Next.js Pages <Head /> does not apply here). */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <ThemeAndAccessibilityScript />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#0a1628" />
        <meta name="msapplication-tap-highlight" content="no" />
      </head>
      <body
        className={`${inter.className} transition-colors duration-300`}
        suppressHydrationWarning
      >
        <AccessibilityProvider>{children}</AccessibilityProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
