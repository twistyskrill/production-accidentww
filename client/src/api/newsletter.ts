import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

export function useNewsletterSubscribe() {
  return useMutation({
    mutationFn: async (email: string) => {
      const { data } = await apiClient.post<{ promoCode?: string; already?: boolean; discountPercent?: number }>(
        '/newsletter/subscribe',
        { email },
      );
      return data;
    },
  });
}
