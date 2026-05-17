import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { useAuthStore } from '../store/auth';
import { useCartStore } from '../store/cart';
import type { CartItem, User } from '../../../shared/types';

export function useServerCart() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const { data } = await apiClient.get<CartItem[]>('/cart');
      return data;
    },
    enabled: !!user,
  });
}

export function useSyncCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (items: Array<{ productId: string; quantity: number; color: string | null }>) => {
      const { data } = await apiClient.put<CartItem[]>('/cart/sync', { items });
      return data;
    },
    onSuccess: (serverItems) => {
      queryClient.setQueryData(['cart'], serverItems);
      useCartStore.getState().clearCart();
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      contactName: string;
      contactEmail: string;
      contactPhone: string;
      deliveryType: 'PICKUP' | 'COURIER' | 'POST';
      deliveryAddress?: string;
      items: Array<{ productId: string; quantity: number }>;
      promoCode?: string;
      pointsToUse?: number;
    }) => {
      const { data } = await apiClient.post<{
        order: { id: string; status: string; total: number; createdAt: string; pointsUsed?: number };
        accessToken?: string;
      }>('/orders', body);
      return data;
    },
    onSuccess: (data) => {
      if (data.accessToken) {
        useAuthStore.getState().setAccessToken(data.accessToken);
      }
      useCartStore.getState().clearCart();
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['users', 'orders'] });
    },
  });
}
