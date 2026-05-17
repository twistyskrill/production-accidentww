import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

export interface TrackedOrder {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  statusComment: string | null;
  total: number;
  subtotal: number;
  discount: number;
  contactName: string;
  contactEmail: string;
  deliveryType: 'PICKUP' | 'COURIER' | 'POST';
  deliveryAddress: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    priceSnapshot: number;
    product: {
      id: string;
      title: string;
      slug: string;
      images: Array<{ url: string }>;
    };
  }>;
}

export function useTrackOrder() {
  return useMutation({
    mutationFn: async ({ id, email }: { id: string; email: string }) => {
      const { data } = await apiClient.get<TrackedOrder>(`/orders/track/${encodeURIComponent(id)}`, {
        params: { email },
      });
      return data;
    },
  });
}
