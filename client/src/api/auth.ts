import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { useAuthStore } from '../store/auth';
import type { AuthTokens } from '../../../shared/types';

async function applyAuth(data: AuthTokens) {
  useAuthStore.getState().setAuth(data.user, data.accessToken);
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { email: string; password: string; name?: string }) => {
      const { data } = await apiClient.post<AuthTokens>('/auth/register', body);
      return data;
    },
    onSuccess: (data) => {
      applyAuth(data);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { email: string; password: string }) => {
      const { data } = await apiClient.post<AuthTokens>('/auth/login', body);
      return data;
    },
    onSuccess: (data) => {
      applyAuth(data);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout');
    },
    onSuccess: () => {
      useAuthStore.getState().logout();
      queryClient.clear();
    },
  });
}
