import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

export function useNotifyOnStock() {
  return useMutation({
    mutationFn: async ({ email, productId }: { email: string; productId: string }) => {
      const { data } = await apiClient.post('/notifications/stock', { email, productId });
      return data as { ok: boolean; already?: boolean };
    },
  });
}
