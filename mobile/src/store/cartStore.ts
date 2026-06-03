import { create } from 'zustand';

export interface CartItem {
  id: string;
  name: string;
  distributorPrice: number;
  mrp: number;
  company?: string;
  packSize?: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addToCart: (product: any) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getCartTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  
  addToCart: (product: any) => {
    const current = get().items;
    const existing = current.find((x) => x.id === product.id);

    if (existing) {
      set({
        items: current.map((x) =>
          x.id === product.id ? { ...x, quantity: x.quantity + 1 } : x
        ),
      });
    } else {
      set({
        items: [...current, {
          id: product.id,
          name: product.name,
          distributorPrice: Number(product.distributorPrice),
          mrp: Number(product.mrp),
          company: product.company,
          packSize: product.packSize,
          quantity: 1,
        }],
      });
    }
  },

  removeFromCart: (productId: string) => {
    set({
      items: get().items.filter((x) => x.id !== productId),
    });
  },

  updateQuantity: (productId: string, quantity: number) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    set({
      items: get().items.map((x) =>
        x.id === productId ? { ...x, quantity } : x
      ),
    });
  },

  clearCart: () => set({ items: [] }),

  getCartTotal: () => {
    return get().items.reduce((sum, item) => sum + item.distributorPrice * item.quantity, 0);
  },
}));
