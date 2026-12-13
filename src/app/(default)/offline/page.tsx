'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/common/Button';
import { Locale } from '@/lib/i18n/config';

const offlineCopy: Record<
  Locale,
  {
    title: string;
    description: string;
    retry: string;
    retryAria: string;
    back: string;
    backAria: string;
    tipsTitle: string;
    tips: string[];
    footer: string;
  }
> = {
  es: {
    title: 'Sin Conexión',
    description:
      'No hay conexión a internet disponible en este momento. Las páginas que visitaste anteriormente están disponibles sin conexión.',
    retry: 'Reintentar Conexión',
    retryAria: 'Reintentar conexión',
    back: 'Volver Atrás',
    backAria: 'Volver atrás',
    tipsTitle: 'Consejos',
    tips: [
      'Verifica tu conexión WiFi o datos móviles',
      'Las páginas visitadas funcionan sin conexión',
      'Los cambios se sincronizarán al reconectar',
    ],
    footer: 'TumiDev Portfolio • Modo Offline Activo',
  },
  en: {
    title: 'Offline',
    description:
      'No internet connection is currently available. Previously visited pages remain available offline.',
    retry: 'Retry Connection',
    retryAria: 'Retry connection',
    back: 'Go Back',
    backAria: 'Go back',
    tipsTitle: 'Tips',
    tips: [
      'Check your Wi-Fi or mobile data connection',
      'Previously visited pages work offline',
      'Changes will sync when reconnected',
    ],
    footer: 'TumiDev Portfolio • Offline Mode Active',
  },
};

export default function OfflinePage() {
  const [locale, setLocale] = useState<Locale>('es');

  useEffect(() => {
    const saved = window.localStorage.getItem('locale');
    if (saved === 'en' || saved === 'es') {
      requestAnimationFrame(() => setLocale(saved));
      return;
    }
    if (window.navigator.language.toLowerCase().startsWith('en')) {
      requestAnimationFrame(() => setLocale('en'));
    }
  }, []);

  const copy = offlineCopy[locale];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-custom px-4 sm:px-6">
      <div className="text-center px-4 py-8 sm:px-6 sm:py-12 max-w-md mx-auto">
        <div className="glass-effect rounded-2xl p-6 sm:p-8 shadow-2xl border border-white/10">
          {/* Offline Icon */}
          <div className="mb-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto bg-white/20 rounded-full flex items-center justify-center">
              <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="text-white sm:w-12 sm:h-12"
              >
                <path
                  d="M23.64 7c-.45-.34-4.93-4-11.64-4-1.5 0-2.89.19-4.15.48L18.18 13.8 23.64 7zm-6.6 8.22L3.27 1.44 2 2.72l2.05 2.06C1.91 5.76.59 6.82.36 7l11.63 14.49.01.01.01-.01 3.9-4.86 3.32 3.32 1.27-1.27-3.46-3.46z"
                  fill="currentColor"
                />
              </svg>
            </div>
          </div>

          {/* Title */}
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            <span aria-hidden="true">🔌 </span>
            {copy.title}
          </h1>

          {/* Description */}
          <p className="text-white/90 mb-6 leading-relaxed text-sm sm:text-base max-ch-65 mx-auto">
            {copy.description}
          </p>

          {/* Actions */}
          <div className="space-y-3 sm:space-y-4">
            <Button
              variant="primary"
              size="full"
              shape="rounded"
              onClick={() => window.location.reload()}
              ariaLabel={copy.retryAria}
            >
              <span aria-hidden="true">🔄 </span>
              {copy.retry}
            </Button>

            <Button
              variant="secondary"
              size="full"
              shape="rounded"
              onClick={() => window.history.back()}
              ariaLabel={copy.backAria}
            >
              ← {copy.back}
            </Button>
          </div>

          {/* Tips */}
          <div className="mt-6 sm:mt-8 p-3 sm:p-4 bg-white/5 rounded-lg border border-white/10">
            <h2 className="text-white font-semibold mb-2 flex items-center gap-2 text-sm sm:text-base">
              <span aria-hidden="true">💡</span> {copy.tipsTitle}
            </h2>
            <ul className="text-white/85 text-xs sm:text-sm space-y-1 text-left max-ch-65 mx-auto">
              {copy.tips.map(tip => (
                <li key={tip}>• {tip}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-gray-300 text-xs sm:text-sm">
          {copy.footer}
        </div>
      </div>
    </div>
  );
}
