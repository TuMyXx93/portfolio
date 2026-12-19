import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { I18nProvider } from '@/lib/i18n/useTranslation';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    button: ({
      children,
      ...props
    }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
      <button {...props}>{children}</button>
    ),
    div: ({
      children,
      initial,
      animate,
      exit,
      transition,
      variants,
      ...props
    }: React.HTMLAttributes<HTMLDivElement> & {
      initial?: unknown;
      animate?: unknown;
      exit?: unknown;
      transition?: unknown;
      variants?: unknown;
    }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
}));

const renderWithProvider = (
  component: React.ReactElement,
  onNavigate: (url: string) => void = jest.fn()
) => {
  return render(
    <I18nProvider initialLocale="es" onNavigate={onNavigate}>
      {component}
    </I18nProvider>
  );
};

describe('LanguageSelector', () => {
  beforeEach(() => {
    const localStorageMock = {
      getItem: jest.fn(key => (key === 'locale' ? 'es' : null)),
      setItem: jest.fn(),
      removeItem: jest.fn(),
    };
    Object.defineProperty(window, 'localStorage', {
      value: localStorageMock,
      writable: true,
    });

    Object.defineProperty(navigator, 'language', {
      writable: true,
      value: 'es-ES',
    });
  });

  test('renders language selector button', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-haspopup', 'listbox');
  });

  test('shows only current language reference code visibly while keeping an accessible name', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    const visibleCode = button.querySelector('span:not(.sr-only)');
    const srOnly = button.querySelector('span.sr-only');

    expect(button).not.toHaveAttribute('aria-label');
    expect(visibleCode).toHaveTextContent(/^ES$/);
    expect(srOnly).toHaveTextContent('— Idioma: Español');
    expect(button).toHaveAccessibleName('ES — Idioma: Español');
  });

  test('opens dropdown when clicked with compact code options', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByText('EN')).toBeInTheDocument();
    const options = screen.getAllByRole('option');
    expect(options[0].querySelector('span:not(.sr-only)')).toHaveTextContent(
      /^ES$/
    );
    expect(options[1].querySelector('span:not(.sr-only)')).toHaveTextContent(
      /^EN$/
    );
    expect(options[0]).not.toHaveAttribute('aria-label');
    expect(options[1]).not.toHaveAttribute('aria-label');
    expect(options[0]).toHaveAccessibleName('ES — Español');
    expect(options[1]).toHaveAccessibleName('EN — English');
  });

  test('shows all available language codes in dropdown', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(2);
    expect(screen.getAllByText('ES')).toHaveLength(2);
    expect(screen.getByText('EN')).toBeInTheDocument();
  });

  test('changes language when option is selected', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    const englishOption = screen.getByRole('option', { name: /english/i });
    fireEvent.click(englishOption);

    expect(button.querySelector('span:not(.sr-only)')).toHaveTextContent(
      /^EN$/
    );
    expect(button).toHaveAccessibleName('EN — Language: English');
  });

  test('closes dropdown after selecting language', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    const englishOption = screen.getByRole('option', { name: /english/i });
    fireEvent.click(englishOption);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('marks current language option as selected', () => {
    renderWithProvider(<LanguageSelector />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    const spanishOption = screen.getByRole('option', { name: /español/i });
    expect(spanishOption).toHaveAttribute('aria-selected', 'true');

    const englishOption = screen.getByRole('option', { name: /english/i });
    expect(englishOption).toHaveAttribute('aria-selected', 'false');
  });

  test('supports upward dropdown placement', () => {
    renderWithProvider(<LanguageSelector direction="up" />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    const listbox = screen.getByRole('listbox');
    expect(listbox.className).toContain('bottom-full');
  });

  test('closes dropdown when backdrop is clicked', () => {
    const { container } = renderWithProvider(<LanguageSelector />);
    const button = screen.getByRole('button');
    fireEvent.click(button);

    const backdrop = container.querySelector('.fixed.inset-0.z-10');
    expect(backdrop).toBeInTheDocument();
    expect(backdrop?.className).not.toContain('sm:hidden');
    if (backdrop) {
      fireEvent.click(backdrop);
    }

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('supports Escape, ArrowDown, ArrowUp, Home and End keyboard navigation', () => {
    renderWithProvider(<LanguageSelector />);
    const button = screen.getByRole('button');
    fireEvent.click(button);

    const listbox = screen.getByRole('listbox');
    const spanishOption = screen.getByRole('option', { name: /español/i });
    const englishOption = screen.getByRole('option', { name: /english/i });

    spanishOption.focus();
    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(englishOption);

    fireEvent.keyDown(listbox, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(spanishOption);

    fireEvent.keyDown(listbox, { key: 'End' });
    expect(document.activeElement).toBe(englishOption);

    fireEvent.keyDown(listbox, { key: 'Home' });
    expect(document.activeElement).toBe(spanishOption);

    fireEvent.keyDown(listbox, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('invokes onNavigate callback on locale switch without JSDOM assign error', () => {
    const onNavigate = jest.fn();
    window.history.replaceState({}, '', '/es');
    renderWithProvider(<LanguageSelector />, onNavigate);

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('option', { name: /english/i }));

    expect(onNavigate).toHaveBeenCalledWith('/en');
  });
});
