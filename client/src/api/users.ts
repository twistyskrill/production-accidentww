import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { useAuthStore } from '../store/auth';
import type { Product, User } from '../../../shared/types';

interface UserOrder {
  id: string;
  status: string;
  statusComment: string | null;
  total: number;
  deliveryType: string;
  deliveryAddress: string | null;
  createdAt: string;
  items: Array<{
    id: string; quantity: number; priceSnapshot: number;
    product: { id: string; title: string; slug: string; images: Array<{ url: string }> };
  }>;
}

export function useProfile() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['users', 'me'],
    queryFn: async () => {
      const { data } = await apiClient.get<User>('/users/me');
      return data;
    },
    enabled: !!user,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name?: string; phone?: string; currentPassword?: string; newPassword?: string }) => {
      const { data } = await apiClient.patch<User>('/users/me', body);
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['users', 'me'], data);
      useAuthStore.getState().setAuth(data, useAuthStore.getState().accessToken!);
    },
  });
}

export function useUserOrders() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['users', 'orders'],
    queryFn: async () => {
      const { data } = await apiClient.get<UserOrder[]>('/users/orders');
      return data;
    },
    enabled: !!user,
  });
}

export function useFavorites() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['users', 'favorites'],
    queryFn: async () => {
      const { data } = await apiClient.get<Product[]>('/users/favorites');
      return data;
    },
    enabled: !!user,
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, isFav }: { productId: string; isFav: boolean }) => {
      if (isFav) {
        await apiClient.delete(`/users/favorites/${productId}`);
      } else {
        await apiClient.post(`/users/favorites/${productId}`);
      }
      return { productId, newState: !isFav };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users', 'favorites'] }),
  });
}
