import React from 'react';
import { Button } from '@/components/common/Button';

interface NotFoundViewProps {
  title?: string;
  description?: string;
  ctaLabel?: string;
  href?: string;
}

export function NotFoundView({
  title = '404 - Página no encontrada',
  description = 'Lo sentimos, la página que buscas no existe.',
  ctaLabel = 'Volver al inicio',
  href = '/',
}: NotFoundViewProps): React.JSX.Element {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-custom px-4 sm:px-6">
      <div className="text-center max-w-md mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-white">
          {title}
        </h1>
        <p className="text-gray-300 mb-8 text-sm md:text-base max-ch-65 mx-auto">
          {description}
        </p>
        <Button
          variant="primary"
          size="md"
          shape="rounded"
          href={href}
          ariaLabel={ctaLabel}
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
