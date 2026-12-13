'use client';
import { useEffect, useRef, useState } from 'react';

interface PWAInstallPrompt {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  updateAvailable: boolean;
}

interface PWAActions {
  installApp: () => Promise<void>;
  updateApp: () => void;
  shareApp: () => Promise<void>;
}

export interface UsePWAOptions {
  enableServiceWorker?: boolean;
  onReload?: () => void;
}

export function usePWA(options: UsePWAOptions = {}): PWAState & PWAActions {
  const enableServiceWorker =
    options.enableServiceWorker ?? process.env.NODE_ENV === 'production';
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<PWAInstallPrompt | null>(
    null
  );
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const hadControllerRef = useRef(false);
  const onReloadRef = useRef<() => void>(
    options.onReload ?? (() => window.location.reload())
  );

  useEffect(() => {
    onReloadRef.current = options.onReload ?? (() => window.location.reload());
  }, [options.onReload]);

  useEffect(() => {
    // Verificar si ya está instalado
    const checkInstalled = () => {
      const isStandalone = window.matchMedia(
        '(display-mode: standalone)'
      ).matches;
      const isInWebApp =
        'standalone' in window.navigator &&
        (window.navigator as Navigator & { standalone?: boolean })
          .standalone === true;
      setIsInstalled(isStandalone || Boolean(isInWebApp));
    };

    // Verificar estado online/offline
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine);
    };

    // Solo recargar cuando ya existía un controller activo (evita recarga en primera visita)
    const handleControllerChange = () => {
      if (!hadControllerRef.current) {
        hadControllerRef.current = true;
        return;
      }
      onReloadRef.current();
    };

    // Registrar Service Worker (únicamente en entorno de producción o habilitado por opción)
    const registerServiceWorker = async () => {
      const sw =
        typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
      if (sw && enableServiceWorker) {
        hadControllerRef.current = Boolean(sw.controller);
        sw.addEventListener('controllerchange', handleControllerChange);

        try {
          const registration = await sw.register('/sw.js', {
            scope: '/',
          });
          registrationRef.current = registration;

          if (registration.waiting) {
            setUpdateAvailable(true);
          }

          // Verificar actualizaciones
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && sw.controller) {
                  setUpdateAvailable(true);
                }
              });
            }
          });
        } catch (error) {
          console.error('Error registrando Service Worker:', error);
        }
      }
    };

    // Manejar evento beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as unknown as PWAInstallPrompt);
      setIsInstallable(true);
    };

    // Event listeners
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // Inicializar
    checkInstalled();
    updateOnlineStatus();
    registerServiceWorker();

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      const sw =
        typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
      if (sw) {
        sw.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, [enableServiceWorker]);

  const installApp = async () => {
    if (!deferredPrompt) {
      return;
    }

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;

      if (outcome === 'accepted') {
        setIsInstalled(true);
      }

      setDeferredPrompt(null);
      setIsInstallable(false);
    } catch (error) {
      console.error('Error durante la instalación:', error);
    }
  };

  const updateApp = () => {
    const sw =
      typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
    if (!sw) return;
    if (registrationRef.current?.waiting) {
      registrationRef.current.waiting.postMessage({ type: 'SKIP_WAITING' });
      return;
    }
    if (typeof sw.getRegistration === 'function') {
      void sw.getRegistration().then(registration => {
        registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
      });
    }
  };

  const shareApp = async () => {
    const shareData = {
      title: 'TumiDev Portfolio',
      text: 'Conoce el portfolio profesional de TumiDev - Desarrollador Full Stack',
      url: window.location.origin,
    };

    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
      } else {
        // Fallback: copiar al clipboard
        await navigator.clipboard.writeText(window.location.origin);

        // Mostrar notificación temporal
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('URL copiada', {
            body: 'La URL del portfolio se copió al clipboard',
            icon: '/images/logo.png',
          });
        }
      }
    } catch (error) {
      console.error('Error compartiendo:', error);
    }
  };

  return {
    // State
    isInstallable,
    isInstalled,
    isOnline,
    updateAvailable,

    // Actions
    installApp,
    updateApp,
    shareApp,
  };
}

export default usePWA;
