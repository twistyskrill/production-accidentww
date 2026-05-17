import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

export interface PromoResult {
  code: string;
  discountPercent: number;
}

export function useValidatePromo() {
  return useMutation({
    mutationFn: async (code: string) => {
      const { data } = await apiClient.post<PromoResult>('/promo/validate', { code });
      return data;
    },
  });
}
