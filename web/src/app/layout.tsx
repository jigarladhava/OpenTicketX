import type { Metadata } from 'next';
import '@/app/globals.css';
import ProvidersLayout from './providers';

export const metadata: Metadata = {
  title: 'OpenTix',
  description: 'OpenTix - Open-source maintenance ticketing platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ProvidersLayout>{children}</ProvidersLayout>
      </body>
    </html>
  );
}
