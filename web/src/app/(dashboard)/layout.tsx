'use client';

import ProvidersLayout from '../providers';
import { useAuthStore } from '@/store/auth';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';

export default function Layout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      router.replace('/login');
    }
  }, [router, hydrate]);

  return (
    <ProvidersLayout>
      <DashboardLayout>{children}</DashboardLayout>
    </ProvidersLayout>
  );
}
