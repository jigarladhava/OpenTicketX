import { useQuery, useMutation, useQueryClient } from 'react-query';
import { notificationsApi } from '../services/endpoints';

export function useNotifications(page = 1, limit = 20) {
  return useQuery(
    ['notifications', page, limit],
    async () => {
      const { data } = await notificationsApi.list({ page, limit });
      return data;
    },
    { staleTime: 30000 },
  );
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation(
    (id: string) => notificationsApi.markRead(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['notifications']);
      },
    },
  );
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation(
    () => notificationsApi.markAllRead(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['notifications']);
      },
    },
  );
}
