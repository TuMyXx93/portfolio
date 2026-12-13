'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from '@/lib/i18n/useTranslation';

export const ConnectionStatus = () => {
  const { t } = useTranslation();
  const [isOnline, setIsOnline] = useState(true);
  const [showStatus, setShowStatus] = useState(false);
  const lastOnlineStatusRef = useRef(true);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    if (isOnline !== lastOnlineStatusRef.current) {
      lastOnlineStatusRef.current = isOnline;

      requestAnimationFrame(() => {
        setShowStatus(true);
      });

      if (isOnline) {
        timeoutRef.current = setTimeout(() => {
          setShowStatus(false);
        }, 3000);
      }
    }
  }, [isOnline]);

  useEffect(() => {
    if (!isOnline) {
      requestAnimationFrame(() => {
        setShowStatus(true);
      });
    }
  }, [isOnline]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <AnimatePresence>
      {showStatus && (
        <motion.div
          initial={{ opacity: 0, y: -100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -100 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="fixed top-0 left-0 right-0 z-40"
          role="status"
          aria-live="polite"
        >
          <div
            className={`w-full py-3 px-4 text-center text-white font-medium ${
              isOnline
                ? 'bg-green-700 shadow-green-700/20'
                : 'bg-red-700 shadow-red-700/20'
            } shadow-lg backdrop-blur-sm`}
          >
            <div className="flex items-center justify-center gap-2">
              {isOnline ? (
                <>
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                    aria-hidden="true"
                  >
                    ✅
                  </motion.div>
                  <span>{t('pwa.connectionRestored')}</span>
                </>
              ) : (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    aria-hidden="true"
                  >
                    📶
                  </motion.div>
                  <span>{t('pwa.offlineBanner')}</span>
                  <motion.div
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="ml-2 text-sm opacity-90"
                  >
                    {t('pwa.offlineModeActive')}
                  </motion.div>
                </>
              )}
            </div>

            {!isOnline && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ delay: 0.3 }}
                className="mt-2 text-sm opacity-90"
              >
                {t('pwa.offlineHint')}
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ConnectionStatus;
