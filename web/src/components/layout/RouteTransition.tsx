'use client';

import { useNavigationStore } from '@/store/navigation';
import PageSkeleton from '@/components/common/PageSkeleton';

export default function RouteTransition({ children }: { children: React.ReactNode }) {
  const isNavigating = useNavigationStore((s) => s.isNavigating);

  return (
    <div style={{ position: 'relative' }}>
      {isNavigating && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, background: '#fff' }}>
          <PageSkeleton variant="stats-and-table" />
        </div>
      )}
      <div style={{ visibility: isNavigating ? 'hidden' : 'visible' }}>
        {children}
      </div>
    </div>
  );
}
