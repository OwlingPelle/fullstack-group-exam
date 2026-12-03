import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CartState {
  items: Record<string, number>
  addItem: (id: string) => void
  clear: () => void
  itemCount: () => number
}

export const useCartStore = create<CartState>()(persist((set, get) => ({
  items: {},
  addItem: (id) =>
    set((state) => ({
      items: {
        ...state.items,
        [id]: (state.items[id] ?? 0) + 1,
      },
    })),
  clear: () => set({ items: {} }),
  itemCount: () => Object.values(get().items).reduce((total, quantity) => total + quantity, 0),
}), {
  name: 'cantina-cart',
  partialize: (state) => ({ items: state.items }),
}))
