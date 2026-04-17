'use client';

import { ConfigProvider, App } from 'antd';
import { QueryClient, QueryClientProvider } from 'react-query';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30000 },
  },
});

function AuthHydrator({ children }: { children: React.ReactNode }) {
  const hydrate = useAuthStore((s) => s.hydrate);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    hydrate();
    setMounted(true);
  }, [hydrate]);

  if (!mounted) return null;
  return <>{children}</>;
}

export default function ProvidersLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        theme={{
          token: { colorPrimary: '#1A365D', borderRadius: 6 },
        }}
      >
        <App>
          <AuthHydrator>{children}</AuthHydrator>
        </App>
      </ConfigProvider>
    </QueryClientProvider>
  );
}
