'use client';
import React from 'react';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { NotFoundView } from '@/components/layout/NotFoundView';

export default function LocaleNotFound(): React.JSX.Element {
  const { t, locale } = useTranslation();

  return (
    <NotFoundView
      title={t('notFound.title')}
      description={t('notFound.description')}
      ctaLabel={t('notFound.backHome')}
      href={`/${locale}`}
    />
  );
}
