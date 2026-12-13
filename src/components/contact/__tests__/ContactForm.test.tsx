import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ContactForm } from '@/components/contact/ContactForm';
import { I18nProvider } from '@/lib/i18n/useTranslation';
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';

type MockMotionProps = React.HTMLAttributes<HTMLElement> & {
  children?: React.ReactNode;
  whileHover?: unknown;
  whileTap?: unknown;
  initial?: unknown;
  animate?: unknown;
  transition?: unknown;
};

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    form: ({
      children,
      whileHover: _whileHover,
      whileTap: _whileTap,
      initial: _initial,
      animate: _animate,
      transition: _transition,
      ...props
    }: MockMotionProps & React.FormHTMLAttributes<HTMLFormElement>) => (
      <form {...props}>{children}</form>
    ),
    button: ({
      children,
      whileHover: _whileHover,
      whileTap: _whileTap,
      initial: _initial,
      animate: _animate,
      transition: _transition,
      ...props
    }: MockMotionProps & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
      <button {...props}>{children}</button>
    ),
    div: ({
      children,
      whileHover: _whileHover,
      whileTap: _whileTap,
      initial: _initial,
      animate: _animate,
      transition: _transition,
      ...props
    }: MockMotionProps) => <div {...props}>{children}</div>,
  },
}));

// Mock fetch
global.fetch = jest.fn();

const VALID_MESSAGE =
  'This is a valid test message with at least 20 characters.';

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <I18nProvider initialLocale="es">
      <AccessibilityProvider>{component}</AccessibilityProvider>
    </I18nProvider>
  );
};

describe('ContactForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Mock localStorage with Spanish locale
    const localStorageMock = {
      getItem: jest.fn(key => (key === 'locale' ? 'es' : null)),
      setItem: jest.fn(),
      removeItem: jest.fn(),
    };
    Object.defineProperty(window, 'localStorage', {
      value: localStorageMock,
      writable: true,
    });

    // Mock navigator.language for Spanish
    Object.defineProperty(navigator, 'language', {
      writable: true,
      value: 'es-ES',
    });

    // Mock matchMedia
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  test('renders all form fields', () => {
    renderWithProviders(<ContactForm />);

    expect(screen.getByLabelText(/nombre/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/asunto/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Mensaje/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /enviar mensaje/i })
    ).toBeInTheDocument();
  });

  test('shows validation errors for empty required fields', async () => {
    renderWithProviders(<ContactForm />);

    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getAllByText(/este campo es requerido/i)).toHaveLength(4);
    });
  });

  test('shows email validation error for invalid email', async () => {
    renderWithProviders(<ContactForm />);

    const emailInput = screen.getByLabelText(/correo electrónico/i);
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });

    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(/correo electrónico inválido/i)
      ).toBeInTheDocument();
    });
  });

  test('validates Zod minLength constraints client-side before calling fetch', async () => {
    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/nombre/i), {
      target: { value: 'Jo' },
    });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/asunto/i), {
      target: { value: 'Hi' },
    });
    fireEvent.change(screen.getByLabelText(/^Mensaje/i), {
      target: { value: 'Too short' },
    });

    fireEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/debe tener al menos 5 caracteres/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/debe tener al menos 20 caracteres/i)
      ).toBeInTheDocument();
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  test('clears error when user starts typing', async () => {
    renderWithProviders(<ContactForm />);

    const nameInput = screen.getByLabelText(/nombre/i);
    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });

    // Trigger validation error
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getAllByText(/este campo es requerido/i)).toHaveLength(4);
    });

    // Start typing to clear error for name field only
    fireEvent.change(nameInput, { target: { value: 'John' } });

    await waitFor(() => {
      const nameError = document.querySelector('#name-error');
      expect(nameError).not.toBeInTheDocument();
      expect(screen.getAllByText(/este campo es requerido/i)).toHaveLength(3);
    });
  });

  test('submits form with valid data', async () => {
    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/nombre/i), {
      target: { value: 'John Doe' },
    });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/asunto/i), {
      target: { value: 'Test Subject' },
    });
    fireEvent.change(screen.getByLabelText(/^Mensaje/i), {
      target: { value: VALID_MESSAGE },
    });

    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'John Doe',
          email: 'john@example.com',
          subject: 'Test Subject',
          message: VALID_MESSAGE,
          website: '',
        }),
      });
    });
  });

  test('shows success message after successful submission', async () => {
    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/nombre/i), {
      target: { value: 'John Doe' },
    });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/asunto/i), {
      target: { value: 'Test Subject' },
    });
    fireEvent.change(screen.getByLabelText(/^Mensaje/i), {
      target: { value: VALID_MESSAGE },
    });

    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(/mensaje enviado correctamente/i)
      ).toBeInTheDocument();
    });
  });

  test('shows error message after failed submission', async () => {
    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/nombre/i), {
      target: { value: 'John Doe' },
    });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/asunto/i), {
      target: { value: 'Test Subject' },
    });
    fireEvent.change(screen.getByLabelText(/^Mensaje/i), {
      target: { value: VALID_MESSAGE },
    });

    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(/error al enviar el mensaje/i)
      ).toBeInTheDocument();
    });
  });

  test('disables form during submission', async () => {
    (fetch as jest.Mock).mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 1000))
    );

    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/nombre/i), {
      target: { value: 'John Doe' },
    });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/asunto/i), {
      target: { value: 'Test Subject' },
    });
    fireEvent.change(screen.getByLabelText(/^Mensaje/i), {
      target: { value: VALID_MESSAGE },
    });

    const submitButton = screen.getByRole('button', {
      name: /enviar mensaje/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/enviando/i)).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });
  });
});
