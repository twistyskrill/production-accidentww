import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Review } from '../../../shared/types';

export function useReviews(slug: string) {
  return useQuery({
    queryKey: ['reviews', slug],
    queryFn: async () => {
      const { data } = await apiClient.get<{ reviews: Review[]; avgRating: number | null; count: number }>(
        `/products/${slug}/reviews`,
      );
      return data;
    },
    enabled: !!slug,
  });
}

export function useCreateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { rating: number; text: string }) => {
      const { data } = await apiClient.post<Review>(`/products/${slug}/reviews`, body);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}

export function useUpdateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, rating, text }: { id: string; rating?: number; text?: string }) => {
      const { data } = await apiClient.patch<Review>(`/products/${slug}/reviews/${id}`, { rating, text });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}

export function useDeleteReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/products/${slug}/reviews/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}

export function useReplyReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) => {
      const { data } = await apiClient.post<Review>(`/products/${slug}/reviews/${id}/reply`, { text });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}

export function useDeleteReply(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete<Review>(`/products/${slug}/reviews/${id}/reply`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}

export function useUploadReviewImages(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ reviewId, files }: { reviewId: string; files: File[] }) => {
      const form = new FormData();
      files.forEach((f) => form.append('images', f));
      const { data } = await apiClient.post(`/products/${slug}/reviews/${reviewId}/images`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}

export function useDeleteReviewImage(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ reviewId, imageId }: { reviewId: string; imageId: string }) => {
      await apiClient.delete(`/products/${slug}/reviews/${reviewId}/images/${imageId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
  });
}
