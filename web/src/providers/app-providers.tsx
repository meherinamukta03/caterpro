import type { ReactNode } from 'react';
import { Toaster } from 'sonner';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <>
      <Toaster
        position="top-right"
        theme="light"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#493B38',
            border: '1px solid #E8D8C6',
          },
        }}
      />
      {children}
    </>
  );
}
