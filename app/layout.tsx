import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Handdown — Campus Marketplace',
  description:
    'Buy, sell, and move second-hand goods safely within your campus community.',
  applicationName: 'Handdown',
  // Tells iOS to open the installed app without Safari chrome.
  appleWebApp: { capable: true, title: 'Handdown', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#6222b1',
  // viewport-fit=cover is what makes the env(safe-area-inset-*) padding in the
  // tab bar and the chat input actually resolve to non-zero on a notched phone.
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  // Not locked: pinch-zoom is an accessibility requirement, and the layout is
  // fluid enough to survive it.
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
