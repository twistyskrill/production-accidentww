import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export interface PhotoWallItem {
  id: string;
  url: string;
  review: {
    id: string;
    rating: number;
    user: { name: string | null };
    product: { slug: string; title: string };
  };
}

export function usePhotoWall() {
  return useQuery({
    queryKey: ['photos', 'wall'],
    queryFn: async () => {
      const { data } = await apiClient.get<PhotoWallItem[]>('/photos');
      return data;
    },
  });
}
