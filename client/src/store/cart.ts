import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '../../../shared/types';

interface LocalCartItem {
  product: Product;
  quantity: number;
  color: string | null;
}

interface CartState {
  items: LocalCartItem[];
  isOpen: boolean;
  addItem: (product: Product, color?: string | null) => void;
  removeItem: (productId: string, color?: string | null) => void;
  updateQty: (productId: string, color: string | null, qty: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  total: () => number;
  count: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product, color = null) => {
        set((state) => {
          const idx = state.items.findIndex(
            (i) => i.product.id === product.id && i.color === color,
          );
          if (idx >= 0) {
            const updated = [...state.items];
            updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
            return { items: updated };
          }
          return { items: [...state.items, { product, quantity: 1, color }] };
        });
      },

      removeItem: (productId, color = null) => {
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.product.id === productId && i.color === color),
          ),
        }));
      },

      updateQty: (productId, color, qty) => {
        if (qty <= 0) {
          get().removeItem(productId, color);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.product.id === productId && i.color === color
              ? { ...i, quantity: qty }
              : i,
          ),
        }));
      },

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      total: () =>
        get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
      count: () =>
        get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'aw-cart' },
  ),
);
