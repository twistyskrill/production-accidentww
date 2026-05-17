import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Product, PaginatedResponse } from '../../../shared/types';

interface AdminOrder {
  id: string;
  status: string;
  statusComment: string | null;
  total: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  deliveryType: string;
  deliveryAddress: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    priceSnapshot: number;
    titleSnapshot: string | null;
    slugSnapshot: string | null;
    product: { id: string; title: string; slug: string } | null;
  }>;
}

// ─── Products ────────────────────────────────────────────────────────────────

export function useAdminProducts() {
  return useQuery({
    queryKey: ['admin', 'products'],
    queryFn: async () => {
      const { data } = await apiClient.get<Product[]>('/admin/products');
      return data;
    },
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<Product> & { categoryId: string; optionValueIds?: string[] }) => {
      const { data } = await apiClient.post<Product>('/admin/products', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<Product> & { id: string; categoryId?: string; optionValueIds?: string[] }) => {
      const { data } = await apiClient.patch<Product>(`/admin/products/${id}`, body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force = false }: { id: string; force?: boolean }) => {
      await apiClient.delete(`/admin/products/${id}`, { params: force ? { force: '1' } : undefined });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
}

export function useUploadImages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, files }: { id: string; files: FileList }) => {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append('images', f));
      const { data } = await apiClient.post(`/admin/products/${id}/images`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
}

export function useDeleteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, imageId }: { productId: string; imageId: string }) => {
      await apiClient.delete(`/admin/products/${productId}/images/${imageId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export function useAdminOrders(status?: string, page = 1) {
  return useQuery({
    queryKey: ['admin', 'orders', status, page],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<AdminOrder>>('/admin/orders', {
        params: { status: status || undefined, page },
      });
      return data;
    },
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, statusComment }: { id: string; status: string; statusComment?: string }) => {
      const { data } = await apiClient.patch(`/admin/orders/${id}/status`, { status, statusComment });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });
}

export function useBulkOrdersStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, status, statusComment }: { ids: string[]; status: string; statusComment?: string }) => {
      const { data } = await apiClient.post('/admin/orders/bulk-status', { ids, status, statusComment });
      return data as { count: number };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });
}

export function useBulkProductAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, action, force }: { ids: string[]; action: 'hide' | 'show' | 'delete'; force?: boolean }) => {
      const { data } = await apiClient.post('/admin/products/bulk', { ids, action, force });
      return data as { count: number; skipped?: number };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
}

export function useReorderProductImages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, order }: { productId: string; order: string[] }) => {
      const { data } = await apiClient.patch(`/admin/products/${productId}/images/order`, { order });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
}

export function useReorderProducts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (order: string[]) => {
      const { data } = await apiClient.patch('/admin/products/order', { order });
      return data as { ok: true; count: number };
    },
    onMutate: async (order) => {
      await qc.cancelQueries({ queryKey: ['admin', 'products'] });
      const prev = qc.getQueryData<Product[]>(['admin', 'products']);
      if (prev) {
        const byId = new Map(prev.map((p) => [p.id, p]));
        const next = order.map((id) => byId.get(id)).filter(Boolean) as Product[];
        // append anything not in `order` (defensive)
        for (const p of prev) if (!order.includes(p.id)) next.push(p);
        qc.setQueryData<Product[]>(['admin', 'products'], next);
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['admin', 'products'], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

// ─── Stats ───────────────────────────────────────────────────────────────────

export interface AdminStats {
  totalOrders: number;
  totalRevenue: number;
  monthlyRevenue: Array<{ month: string; revenue: number; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
}

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<AdminStats>('/admin/stats');
      return data;
    },
  });
}

// ─── Promo Codes ─────────────────────────────────────────────────────────────

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  isActive: boolean;
  expiresAt: string | null;
  usedCount: number;
  createdAt: string;
}

export function useAdminPromos() {
  return useQuery({
    queryKey: ['admin', 'promo'],
    queryFn: async () => {
      const { data } = await apiClient.get<PromoCode[]>('/admin/promo');
      return data;
    },
  });
}

export function useCreatePromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { code: string; discountPercent: number; expiresAt?: string }) => {
      const { data } = await apiClient.post<PromoCode>('/admin/promo', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'promo'] }),
  });
}

export function useTogglePromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { data } = await apiClient.patch<PromoCode>(`/admin/promo/${id}`, { isActive });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'promo'] }),
  });
}

// ─── Product Options ─────────────────────────────────────────────────────────

export interface AdminOptionValue {
  id: string;
  value: string;
  sortOrder: number;
  priceDelta: number;
  stock: number | null;
  colorHex: string | null;
  imageUrl: string | null;
  optionId: string;
}

export interface AdminProductOption {
  id: string;
  name: string;
  sortOrder: number;
  values: AdminOptionValue[];
}

export function useAdminOptions() {
  return useQuery({
    queryKey: ['admin', 'options'],
    queryFn: async () => {
      const { data } = await apiClient.get<AdminProductOption[]>('/admin/options');
      return data;
    },
  });
}

export function useCreateOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await apiClient.post<AdminProductOption>('/admin/options', { name });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'options'] }),
  });
}

export function useUpdateOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { data } = await apiClient.patch<AdminProductOption>(`/admin/options/${id}`, { name });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'options'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useDeleteOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/admin/options/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'options'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export type CreateOptionValueBody = {
  optionId: string;
  value: string;
  priceDelta?: number;
  stock?: number | null;
  colorHex?: string | null;
  imageUrl?: string | null;
};

export function useCreateOptionValue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ optionId, ...body }: CreateOptionValueBody) => {
      const { data } = await apiClient.post<AdminOptionValue>(`/admin/options/${optionId}/values`, body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'options'] }),
  });
}

export type UpdateOptionValueBody = {
  optionId: string;
  valueId: string;
  value?: string;
  priceDelta?: number;
  stock?: number | null;
  colorHex?: string | null;
  imageUrl?: string | null;
};

export function useUpdateOptionValue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ optionId, valueId, ...body }: UpdateOptionValueBody) => {
      const { data } = await apiClient.patch<AdminOptionValue>(`/admin/options/${optionId}/values/${valueId}`, body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'options'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUploadOptionValueImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ optionId, valueId, file }: { optionId: string; valueId: string; file: File }) => {
      const form = new FormData();
      form.append('image', file);
      const { data } = await apiClient.post<AdminOptionValue>(
        `/admin/options/${optionId}/values/${valueId}/image`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'options'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useDeleteOptionValue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ optionId, valueId }: { optionId: string; valueId: string }) => {
      await apiClient.delete(`/admin/options/${optionId}/values/${valueId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'options'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
