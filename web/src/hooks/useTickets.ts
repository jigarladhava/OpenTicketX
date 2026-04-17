import { useQuery, useMutation, useQueryClient } from 'react-query';
import { ticketsApi } from '../services/endpoints';
import { Ticket } from '../types';

export function useTickets(page = 1, limit = 20, filters?: any) {
  return useQuery(
    ['tickets', page, limit, filters],
    async () => {
      const { data } = await ticketsApi.list({ page, limit, ...filters });
      return data;
    },
    { staleTime: 15000 },
  );
}

export function useTicket(id: string) {
  return useQuery(
    ['ticket', id],
    async () => {
      const { data } = await ticketsApi.get(id);
      return data;
    },
    { enabled: !!id, staleTime: 10000 },
  );
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation(
    (data: any) => ticketsApi.create(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['tickets']);
      },
    },
  );
}

export function useUpdateTicket() {
  const queryClient = useQueryClient();
  return useMutation(
    ({ id, data }: { id: string; data: any }) => ticketsApi.update(id, data),
    {
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries(['tickets']);
        queryClient.invalidateQueries(['ticket', variables.id]);
      },
    },
  );
}

export function useTransitionTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation(
    ({ id, data }: { id: string; data: any }) => ticketsApi.transitionStatus(id, data),
    {
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries(['tickets']);
        queryClient.invalidateQueries(['ticket', variables.id]);
      },
    },
  );
}
