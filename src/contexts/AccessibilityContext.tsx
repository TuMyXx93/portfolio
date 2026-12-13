'use client';
import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useState,
  ReactNode,
} from 'react';

export interface AccessibilityState {
  highContrast: boolean;
  reducedMotion: boolean;
  announcements: boolean;
}

type AccessibilityAction =
  | { type: 'TOGGLE_HIGH_CONTRAST' }
  | { type: 'SET_HIGH_CONTRAST'; payload: boolean }
  | { type: 'TOGGLE_REDUCED_MOTION' }
  | { type: 'SET_REDUCED_MOTION'; payload: boolean }
  | { type: 'TOGGLE_ANNOUNCEMENTS' }
  | { type: 'RESET_ALL' }
  | { type: 'LOAD_PREFERENCES'; payload: Partial<AccessibilityState> };

const STORAGE_KEY = 'accessibility-preferences';

const initialState: AccessibilityState = {
  highContrast: false,
  reducedMotion: false,
  announcements: true,
};

function sanitizePreferences(raw: unknown): Partial<AccessibilityState> {
  if (!raw || typeof raw !== 'object') {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const cleaned: Partial<AccessibilityState> = {};

  if (typeof obj.highContrast === 'boolean') {
    cleaned.highContrast = obj.highContrast;
  }
  if (typeof obj.reducedMotion === 'boolean') {
    cleaned.reducedMotion = obj.reducedMotion;
  }
  if (typeof obj.announcements === 'boolean') {
    cleaned.announcements = obj.announcements;
  }

  return cleaned;
}

function accessibilityReducer(
  state: AccessibilityState,
  action: AccessibilityAction
): AccessibilityState {
  switch (action.type) {
    case 'TOGGLE_HIGH_CONTRAST':
      return { ...state, highContrast: !state.highContrast };
    case 'SET_HIGH_CONTRAST':
      return { ...state, highContrast: action.payload };
    case 'TOGGLE_REDUCED_MOTION':
      return { ...state, reducedMotion: !state.reducedMotion };
    case 'SET_REDUCED_MOTION':
      return { ...state, reducedMotion: action.payload };
    case 'TOGGLE_ANNOUNCEMENTS':
      return { ...state, announcements: !state.announcements };
    case 'RESET_ALL':
      return initialState;
    case 'LOAD_PREFERENCES':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

interface AccessibilityContextType {
  state: AccessibilityState;
  dispatch: React.Dispatch<AccessibilityAction>;
  announceToScreenReader: (
    message: string,
    priority?: 'polite' | 'assertive'
  ) => void;
  applyAccessibilityClasses: () => void;
}

const AccessibilityContext = createContext<
  AccessibilityContextType | undefined
>(undefined);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(accessibilityReducer, initialState);
  const [hasLoadedPreferences, setHasLoadedPreferences] = useState(false);

  // Load persisted preferences and subscribe to OS media queries
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const contrastQuery = window.matchMedia('(prefers-contrast: high)');
    const savedPreferences = localStorage.getItem(STORAGE_KEY);

    let hasExplicitSaved = false;
    if (savedPreferences) {
      try {
        const parsed = sanitizePreferences(JSON.parse(savedPreferences));
        if (Object.keys(parsed).length > 0) {
          hasExplicitSaved = true;
          dispatch({ type: 'LOAD_PREFERENCES', payload: parsed });
        }
      } catch {
        hasExplicitSaved = false;
      }
    }

    if (!hasExplicitSaved) {
      dispatch({ type: 'SET_REDUCED_MOTION', payload: motionQuery.matches });
      dispatch({ type: 'SET_HIGH_CONTRAST', payload: contrastQuery.matches });
    }

    requestAnimationFrame(() => {
      setHasLoadedPreferences(true);
    });

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        dispatch({ type: 'SET_REDUCED_MOTION', payload: event.matches });
      }
    };

    const handleContrastChange = (event: MediaQueryListEvent) => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        dispatch({ type: 'SET_HIGH_CONTRAST', payload: event.matches });
      }
    };

    motionQuery.addEventListener('change', handleMotionChange);
    contrastQuery.addEventListener('change', handleContrastChange);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      contrastQuery.removeEventListener('change', handleContrastChange);
    };
  }, []);

  // Persist only after initial load completes to avoid React StrictMode overwriting storage
  useEffect(() => {
    if (typeof window !== 'undefined' && hasLoadedPreferences) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [state, hasLoadedPreferences]);

  const applyAccessibilityClasses = useCallback(() => {
    if (typeof document === 'undefined') return;

    const html = document.documentElement;
    html.classList.remove('high-contrast', 'reduced-motion');

    if (state.highContrast) html.classList.add('high-contrast');
    if (state.reducedMotion) html.classList.add('reduced-motion');
  }, [state.highContrast, state.reducedMotion]);

  useEffect(() => {
    applyAccessibilityClasses();
  }, [applyAccessibilityClasses]);

  const announceToScreenReader = useCallback(
    (message: string, priority: 'polite' | 'assertive' = 'polite') => {
      if (!state.announcements || typeof document === 'undefined') return;

      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', priority);
      announcement.setAttribute('aria-atomic', 'true');
      announcement.className = 'sr-only';
      announcement.textContent = message;

      document.body.appendChild(announcement);

      setTimeout(() => {
        announcement.remove();
      }, 1000);
    },
    [state.announcements]
  );

  const contextValue = {
    state,
    dispatch,
    announceToScreenReader,
    applyAccessibilityClasses,
  };

  return (
    <AccessibilityContext.Provider value={contextValue}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAdvancedAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error(
      'useAdvancedAccessibility must be used within an AccessibilityProvider'
    );
  }
  return context;
}

export default AccessibilityProvider;
