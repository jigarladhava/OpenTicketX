import { useQuery } from 'react-query';
import { dashboardApi } from '../services/endpoints';
import { DashboardStats } from '../types';

export function useDashboardStats() {
  return useQuery<DashboardStats>(
    ['dashboard-stats'],
    async () => {
      const { data } = await dashboardApi.stats();
      return data;
    },
    { staleTime: 60000, refetchInterval: 120000 },
  );
}
