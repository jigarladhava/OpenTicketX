'use client';

import { useAuthStore } from '@/store/auth';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import RouteTransition from '@/components/layout/RouteTransition';

export default function Layout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      router.replace('/login');
    }
  }, [router, hydrate]);

  return (
    <DashboardLayout>
      <RouteTransition>{children}</RouteTransition>
    </DashboardLayout>
  );
}
