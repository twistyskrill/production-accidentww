import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Product, Category, PaginatedResponse } from '../../../shared/types';

export interface ProductsParams {
  search?: string;
  sort?: 'default' | 'newest' | 'price_asc' | 'price_desc';
  category?: string;
  page?: number;
  limit?: number;
}

export function useProducts(params: ProductsParams = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<Product>>('/products', { params });
      return data;
    },
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const { data } = await apiClient.get<Product>(`/products/${slug}`);
      return data;
    },
    enabled: !!slug,
  });
}

export function useSimilarProducts(slug: string) {
  return useQuery({
    queryKey: ['products', 'similar', slug],
    queryFn: async () => {
      const { data } = await apiClient.get<Product[]>(`/products/${slug}/similar`);
      return data;
    },
    enabled: !!slug,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await apiClient.get<Category[]>('/categories');
      return data;
    },
    staleTime: Infinity,
  });
}
