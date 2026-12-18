import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || 'http://localhost:3000'),
  title: {
    default: 'Crystal People (Lite)',
    template: '%s | Crystal People (Lite)',
  },
  description: 'A prototype for monthly employee performance reviews and feedback.',
  icons: {
    icon: [
      { url: '/brand/favicon.ico', sizes: '16x16 32x32 48x48 64x64' },
      { url: '/brand/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: [{ url: '/brand/apple-touch-icon.png', sizes: '180x180' }],
  },
  openGraph: {
    images: [
      { url: '/brand/share-card-1200.png', width: 1200, height: 630, alt: 'Crystal People' },
    ],
  },
  manifest: '/brand/site.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
