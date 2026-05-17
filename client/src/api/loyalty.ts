import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export type LoyaltyTxType = 'EARN' | 'SPEND';

export interface LoyaltyTx {
  id: string;
  type: LoyaltyTxType;
  amount: number;
  note: string | null;
  orderId: string | null;
  createdAt: string;
}

export function useLoyalty(enabled = true) {
  return useQuery({
    queryKey: ['loyalty', 'me'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ points: number; transactions: LoyaltyTx[] }>('/loyalty/me');
      return data;
    },
    enabled,
  });
}
