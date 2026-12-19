import React from 'react';
import type { Metadata, Viewport } from 'next';
import { defaultLocale } from '@/lib/i18n/config';
import {
  buildBaseMetadata,
  DocumentShell,
} from '@/components/layout/DocumentShell';
import { NotFoundView } from '@/components/layout/NotFoundView';

export const viewport: Viewport = {
  themeColor: '#0a1628',
};

export const metadata: Metadata = {
  ...buildBaseMetadata(),
  title: '404 - Página no encontrada | TumiDev',
  description: 'La página solicitada no existe o fue movida.',
};

export default function GlobalNotFound(): React.JSX.Element {
  return (
    <DocumentShell lang={defaultLocale}>
      <NotFoundView />
    </DocumentShell>
  );
}
