'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { locales, Locale } from '@/lib/i18n/config';

const languageNames: Record<Locale, string> = {
  es: 'Español',
  en: 'English',
};

const languageCodes: Record<Locale, string> = {
  es: 'ES',
  en: 'EN',
};

interface LanguageSelectorProps {
  className?: string;
  direction?: 'up' | 'down';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  direction = 'down',
}) => {
  const { locale, setLocale, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const activeIdx = Math.max(0, locales.indexOf(locale));
      requestAnimationFrame(() => {
        optionRefs.current[activeIdx]?.focus();
      });
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [isOpen, locale]);

  const handleLocaleChange = (newLocale: Locale) => {
    setLocale(newLocale);
    setIsOpen(false);
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    const total = locales.length;
    const currentIndex = optionRefs.current.findIndex(
      el => el === document.activeElement
    );

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = currentIndex >= 0 ? (currentIndex + 1) % total : 0;
      optionRefs.current[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev =
        currentIndex >= 0 ? (currentIndex - 1 + total) % total : total - 1;
      optionRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      optionRefs.current[total - 1]?.focus();
    }
  };

  const dropdownVariants = {
    hidden: {
      opacity: 0,
      y: direction === 'down' ? -10 : 10,
      scale: 0.95,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
    },
    exit: {
      opacity: 0,
      y: direction === 'down' ? -10 : 10,
      scale: 0.95,
    },
  };

  return (
    <div className={`relative ${className}`}>
      {/* Current Language Button */}
      <button
        ref={triggerRef}
        onClick={() => setIsOpen(prev => !prev)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-400/30 bg-[#0d1c30]/80 hover:bg-amber-400/15 hover:border-amber-400 text-amber-400 backdrop-blur-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="text-xs sm:text-sm font-semibold tracking-wider uppercase">
          {languageCodes[locale]}
        </span>
        <span className="sr-only">
          {` — ${t('nav.language')}: ${languageNames[locale]}`}
        </span>
        <svg
          className={`w-3.5 h-3.5 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop for clicking outside on both mobile and desktop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-10 bg-black/20"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Dropdown */}
            <motion.div
              variants={dropdownVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.2 }}
              onKeyDown={handleListKeyDown}
              className={`absolute right-0 left-auto z-20 mt-2 min-w-[5rem] bg-[#0d1c30]/95 backdrop-blur-md rounded-xl shadow-xl border border-white/15 overflow-hidden ${
                direction === 'up' ? 'bottom-full mb-2' : 'top-full'
              }`}
              role="listbox"
              aria-label={t('nav.language')}
            >
              {locales.map((lng, idx) => (
                <button
                  key={lng}
                  ref={el => {
                    optionRefs.current[idx] = el;
                  }}
                  onClick={() => handleLocaleChange(lng)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors focus:outline-none focus-visible:bg-amber-400/20 ${
                    locale === lng
                      ? 'bg-amber-400/15 text-amber-400 font-semibold'
                      : 'text-gray-200 hover:bg-white/10 hover:text-amber-300'
                  }`}
                  role="option"
                  aria-selected={locale === lng}
                >
                  <span className="text-xs sm:text-sm tracking-wider uppercase">
                    {languageCodes[lng]}
                  </span>
                  <span className="sr-only">{` — ${languageNames[lng]}`}</span>
                  {locale === lng && (
                    <svg
                      className="w-3.5 h-3.5 text-amber-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LanguageSelector;
