import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Footer, Navbar } from '@/components/layout';
import { AppProviders } from '@/providers/app-providers';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Feastify',
    template: '%s | Feastify',
  },
  description: 'Catering service management platform',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-hidden bg-[#F3E9DC] text-[#493B38] antialiased">
        <AppProviders>
          <div className="flex min-h-screen flex-col overflow-x-hidden">
            <Navbar />
            <div className="flex-1">{children}</div>
            <Footer />
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
