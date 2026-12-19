import { act, renderHook, waitFor } from '@testing-library/react';
import { usePWA } from '@/hooks/usePWA';

describe('usePWA', () => {
  const originalServiceWorkerDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    'serviceWorker'
  );

  afterEach(() => {
    if (originalServiceWorkerDescriptor) {
      Object.defineProperty(
        navigator,
        'serviceWorker',
        originalServiceWorkerDescriptor
      );
    } else {
      delete (navigator as unknown as Record<string, unknown>).serviceWorker;
    }
    jest.restoreAllMocks();
  });

  // spec:0002#RF-08
  it('sends SKIP_WAITING to registration.waiting instead of controller and cleans up listeners', async () => {
    const waitingPostMessage = jest.fn();
    const controllerPostMessage = jest.fn();

    const registration = {
      waiting: { postMessage: waitingPostMessage },
      installing: null,
      addEventListener: jest.fn(),
    };

    const swMock = {
      controller: { postMessage: controllerPostMessage },
      register: jest.fn().mockResolvedValue(registration),
      getRegistration: jest.fn().mockResolvedValue(registration),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      value: swMock,
      configurable: true,
    });

    const { result, unmount } = renderHook(() =>
      usePWA({ enableServiceWorker: true })
    );

    await waitFor(() => {
      expect(swMock.register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
      expect(result.current.updateAvailable).toBe(true);
    });

    act(() => {
      result.current.updateApp();
    });

    expect(waitingPostMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(controllerPostMessage).not.toHaveBeenCalled();

    unmount();
    expect(swMock.removeEventListener).toHaveBeenCalledWith(
      'controllerchange',
      expect.any(Function)
    );
  });

  // spec:0002#RF-08
  it('falls back to navigator.serviceWorker.getRegistration().waiting when registrationRef is unset', async () => {
    const waitingPostMessage = jest.fn();
    const swMock = {
      controller: {},
      register: jest.fn().mockRejectedValue(new Error('Register skipped')),
      getRegistration: jest.fn().mockResolvedValue({
        waiting: { postMessage: waitingPostMessage },
      }),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      value: swMock,
      configurable: true,
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => usePWA({ enableServiceWorker: true }));

    await waitFor(() => {
      expect(swMock.register).toHaveBeenCalled();
    });

    act(() => {
      result.current.updateApp();
    });

    await waitFor(() => {
      expect(waitingPostMessage).toHaveBeenCalledWith({
        type: 'SKIP_WAITING',
      });
    });
  });

  // spec:0002#RF-08
  it('does not reload on first controller claim, reloads only when updating an existing controller', async () => {
    const reloadMock = jest.fn();
    let controllerChangeHandler: (() => void) | undefined;

    const swMockFirstVisit = {
      controller: null,
      register: jest.fn().mockResolvedValue({
        waiting: null,
        installing: null,
        addEventListener: jest.fn(),
      }),
      addEventListener: jest.fn((event: string, cb: () => void) => {
        if (event === 'controllerchange') controllerChangeHandler = cb;
      }),
      removeEventListener: jest.fn(),
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      value: swMockFirstVisit,
      configurable: true,
    });

    const { unmount } = renderHook(() =>
      usePWA({ enableServiceWorker: true, onReload: reloadMock })
    );

    await waitFor(() => {
      expect(swMockFirstVisit.register).toHaveBeenCalled();
    });

    // First claim should NOT trigger reload
    act(() => {
      controllerChangeHandler?.();
    });
    expect(reloadMock).not.toHaveBeenCalled();

    // Subsequent controller change (real update) DOES reload
    act(() => {
      controllerChangeHandler?.();
    });
    expect(reloadMock).toHaveBeenCalledTimes(1);

    unmount();
  });

  // spec:0002#RF-08
  it('detects updatefound when a new worker installs over an active controller', async () => {
    let updateFoundCb: (() => void) | undefined;
    let stateChangeCb: (() => void) | undefined;

    const installingWorker = {
      state: 'installing',
      addEventListener: jest.fn((event: string, cb: () => void) => {
        if (event === 'statechange') stateChangeCb = cb;
      }),
    };

    const swMock = {
      controller: {},
      register: jest.fn().mockResolvedValue({
        waiting: null,
        installing: installingWorker,
        addEventListener: jest.fn((event: string, cb: () => void) => {
          if (event === 'updatefound') updateFoundCb = cb;
        }),
      }),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      value: swMock,
      configurable: true,
    });

    const { result } = renderHook(() => usePWA({ enableServiceWorker: true }));

    await waitFor(() => {
      expect(updateFoundCb).toBeDefined();
    });

    expect(result.current.updateAvailable).toBe(false);

    act(() => {
      updateFoundCb?.();
      installingWorker.state = 'installed';
      stateChangeCb?.();
    });

    expect(result.current.updateAvailable).toBe(true);
  });

  // spec:0002#RF-08
  it('tracks install prompt and online/offline transitions', async () => {
    const promptMock = jest.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => usePWA({ enableServiceWorker: false }));

    const installEvent = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    installEvent.prompt = promptMock;
    installEvent.userChoice = Promise.resolve({ outcome: 'accepted' });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    expect(result.current.isInstallable).toBe(true);

    await act(async () => {
      await result.current.installApp();
    });

    expect(promptMock).toHaveBeenCalled();
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.isInstallable).toBe(false);

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        value: false,
        configurable: true,
      });
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current.isOnline).toBe(false);

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        value: true,
        configurable: true,
      });
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current.isOnline).toBe(true);
  });
});
