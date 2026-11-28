import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import api from "@/lib/axios";
import ENDPOINTS from "@/lib/endpoints";

export type CartProductSnapshot = {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  price: number;
  weightGrams?: number;
  weight?: string;
  image: string;
  stockQuantity?: number;
};

export type CartLine = {
  id: string;
  qty: number;
  snapshot?: CartProductSnapshot;
};

type StoreState = {
  cart: CartLine[];
  wishlist: string[];
  cartOpen: boolean;
};

type StoreValue = StoreState & {
  ready: boolean;
  cartItems: { product: CartProductSnapshot; qty: number }[];
  cartCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  addToCart: (itemOrId: string | Record<string, any>, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleWishlist: (id: string) => void;
  inWishlist: (id: string) => boolean;
  setCartOpen: (open: boolean) => void;
};

const STORAGE_KEY = "nirvana-republic-cart-v2";

const emptyState: StoreState = {
  cart: [],
  wishlist: [],
  cartOpen: false,
};

const StoreContext = createContext<StoreValue | null>(null);

function normalizeSnapshot(raw: any): CartProductSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw._id || raw.id || "").trim();
  if (!id) return null;

  return {
    id,
    _id: id,
    name: String(raw.name || raw.title || "Wellness Essential"),
    slug: String(raw.slug || id),
    price: Math.max(0, Number(raw.price) || 0),
    weightGrams: raw.weightGrams ? Number(raw.weightGrams) : undefined,
    weight: raw.netWeight || raw.weight || (raw.weightGrams ? `${raw.weightGrams}g` : "250g"),
    image: String(raw.thumbnail || raw.image || raw.images?.[0] || ""),
    stockQuantity:
      raw.stockQuantity !== undefined ? Number(raw.stockQuantity) : undefined,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(emptyState);
  const [catalogMap, setCatalogMap] = useState<Record<string, CartProductSnapshot>>({});
  const [ready, setReady] = useState(false);

  // Hydrate persisted cart safely
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const safeCart: CartLine[] = Array.isArray(parsed?.cart)
          ? parsed.cart
              .filter(
                (l: any) =>
                  l &&
                  typeof l.id === "string" &&
                  Number.isInteger(Number(l.qty)) &&
                  Number(l.qty) > 0
              )
              .map((l: any) => ({
                id: String(l.id),
                qty: Math.min(20, Math.max(1, Number(l.qty))),
                snapshot: normalizeSnapshot(l.snapshot) || undefined,
              }))
          : [];

        const safeWishlist: string[] = Array.isArray(parsed?.wishlist)
          ? parsed.wishlist.filter((w: any) => typeof w === "string")
          : [];

        setState({ cart: safeCart, wishlist: safeWishlist, cartOpen: false });
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  // Sync live prices & stock from backend catalog so displayed cart values never go stale
  useEffect(() => {
    let isMounted = true;
    const syncCatalog = async () => {
      try {
        const { data } = await api.get(ENDPOINTS.PRODUCTS.GET_ALL, {
          params: { limit: 100 },
        });
        const rawList = data?.data?.products || data?.data || [];
        if (isMounted && Array.isArray(rawList)) {
          const map: Record<string, CartProductSnapshot> = {};
          for (const item of rawList) {
            const snap = normalizeSnapshot(item);
            if (snap) map[snap.id] = snap;
          }
          setCatalogMap(map);
        }
      } catch {
        // Fallback to stored snapshots if offline
      }
    };
    syncCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  // Persist cart & wishlist
  useEffect(() => {
    if (!ready) return;
    const { cartOpen: _ignored, ...persisted } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  }, [state, ready]);

  const addToCart = useCallback(
    (itemOrId: string | Record<string, any>, qty = 1) => {
      const safeQty = Math.min(20, Math.max(1, Math.floor(Number(qty) || 1)));
      const id =
        typeof itemOrId === "string"
          ? itemOrId.trim()
          : String(itemOrId?._id || itemOrId?.id || "").trim();

      if (!id) return;

      const incomingSnapshot =
        typeof itemOrId === "object" ? normalizeSnapshot(itemOrId) : null;

      setState((s) => {
        const existing = s.cart.find((l) => l.id === id);
        return {
          ...s,
          cartOpen: true,
          cart: existing
            ? s.cart.map((l) =>
                l.id === id
                  ? {
                      ...l,
                      qty: Math.min(l.qty + safeQty, 20),
                      snapshot: incomingSnapshot || l.snapshot,
                    }
                  : l
              )
            : [
                ...s.cart,
                {
                  id,
                  qty: safeQty,
                  snapshot: incomingSnapshot || catalogMap[id],
                },
              ],
        };
      });
    },
    [catalogMap]
  );

  const setQty = useCallback((id: string, qty: number) => {
    const safeQty = Math.floor(Number(qty) || 0);
    setState((s) => ({
      ...s,
      cart:
        safeQty <= 0
          ? s.cart.filter((l) => l.id !== id)
          : s.cart.map((l) =>
              l.id === id ? { ...l, qty: Math.min(safeQty, 20) } : l
            ),
    }));
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setState((s) => ({ ...s, cart: s.cart.filter((l) => l.id !== id) }));
  }, []);

  const clearCart = useCallback(
    () => setState((s) => ({ ...s, cart: [] })),
    []
  );

  const toggleWishlist = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      wishlist: s.wishlist.includes(id)
        ? s.wishlist.filter((w) => w !== id)
        : [...s.wishlist, id],
    }));
  }, []);

  const setCartOpen = useCallback(
    (cartOpen: boolean) => setState((s) => ({ ...s, cartOpen })),
    []
  );

  const cartItems = useMemo(() => {
    return state.cart
      .map((line) => {
        const liveProduct = catalogMap[line.id] || line.snapshot;
        if (!liveProduct) return null;
        return { product: liveProduct, qty: line.qty };
      })
      .filter((x): x is { product: CartProductSnapshot; qty: number } => x !== null);
  }, [state.cart, catalogMap]);

  const subtotal = useMemo(
    () => cartItems.reduce((sum, l) => sum + l.product.price * l.qty, 0),
    [cartItems]
  );
  const shipping = subtotal === 0 || subtotal >= 799 ? 0 : 59;
  const cartCount = useMemo(
    () => cartItems.reduce((sum, l) => sum + l.qty, 0),
    [cartItems]
  );

  const value: StoreValue = {
    ...state,
    ready,
    cartItems,
    cartCount,
    subtotal,
    shipping,
    total: subtotal + shipping,
    addToCart,
    setQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    inWishlist: (id) => state.wishlist.includes(id),
    setCartOpen,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}