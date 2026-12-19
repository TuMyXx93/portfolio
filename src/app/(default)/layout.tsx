import React from 'react';
import type { Metadata, Viewport } from 'next';
import { defaultLocale } from '@/lib/i18n/config';
import {
  buildBaseMetadata,
  DocumentShell,
} from '@/components/layout/DocumentShell';

export const viewport: Viewport = {
  themeColor: '#0a1628',
};

export const metadata: Metadata = buildBaseMetadata();

export default function DefaultRootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return <DocumentShell lang={defaultLocale}>{children}</DocumentShell>;
}
