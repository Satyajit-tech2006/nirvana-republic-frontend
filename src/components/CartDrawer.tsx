import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { inr } from "@/lib/format";

const PALETTE = {
  olive: "#4D694E",
  cream: "#FFF3D5",
  forest: "#324633",
  amber: "#C87A3E",
  charcoal: "#1E261F",
} as const;

const SERIF = "font-['Fraunces',ui-serif,Georgia,serif]";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartItems,
    cartCount,
    subtotal,
    shipping,
    total,
    setQty,
    removeFromCart,
  } = useStore();

  const navigate = useNavigate();

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartOpen(false);
    };
    if (cartOpen) {
      window.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const freeShippingRemaining = Math.max(0, 799 - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-black/50 backdrop-blur-2xs transition-opacity"
      />

      {/* Drawer Panel */}
      <aside
        aria-label="Shopping Bag"
        className="relative z-10 flex h-dvh w-full max-w-md flex-col justify-between border-l shadow-2xl"
        style={{
          backgroundColor: PALETTE.cream,
          borderColor: `${PALETTE.olive}26`,
          color: PALETTE.charcoal,
        }}
      >
        {/* Top Header */}
        <div
          className="flex items-center justify-between border-b px-4 py-3.5"
          style={{ borderColor: `${PALETTE.olive}26` }}
        >
          <div className="flex items-center gap-2">
            <ShoppingBag size={16} style={{ color: PALETTE.olive }} />
            <h2 className={`${SERIF} text-lg font-normal`}>
              Your Bag{" "}
              <span className="font-mono text-xs opacity-60">({cartCount})</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="flex h-7 w-7 items-center justify-center rounded-full border transition-colors hover:bg-white"
            style={{ borderColor: `${PALETTE.olive}33` }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Free Shipping Progress Strip */}
        {cartItems.length > 0 && (
          <div
            className="border-b px-4 py-2 font-mono text-[10px] uppercase tracking-wider"
            style={{
              backgroundColor: `${PALETTE.olive}12`,
              borderColor: `${PALETTE.olive}1F`,
              color: PALETTE.olive,
            }}
          >
            {freeShippingRemaining > 0 ? (
              <span>
                Add <strong>{inr(freeShippingRemaining)}</strong> more for free shipping
              </span>
            ) : (
              <span>Complimentary standard shipping unlocked</span>
            )}
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {cartItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div
                className="mb-3 flex h-11 w-11 items-center justify-center rounded-full"
                style={{
                  backgroundColor: `${PALETTE.olive}15`,
                  color: PALETTE.olive,
                }}
              >
                <ShoppingBag size={18} strokeWidth={1.5} />
              </div>
              <p className={`${SERIF} text-lg`}>Your bag is empty</p>
              <p className="mt-1 max-w-xs text-xs opacity-65">
                Explore our wellness essentials and add items to begin your order.
              </p>
              <Link
                to="/shop"
                onClick={() => setCartOpen(false)}
                className="mt-4 rounded-full px-5 py-2 font-mono text-[10.5px] uppercase tracking-wider transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: PALETTE.olive,
                  color: PALETTE.cream,
                }}
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: `${PALETTE.olive}1F` }}>
              {cartItems.map(({ product, qty }) => (
                <li key={product.id} className="flex gap-3 py-3">
                  <Link
                    to={`/shop/${product.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border bg-white"
                    style={{ borderColor: `${PALETTE.olive}1F` }}
                  >
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/shop/${product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className={`${SERIF} line-clamp-1 text-sm font-normal hover:underline`}
                        >
                          {product.name}
                        </Link>
                        <p className="font-mono text-[10px] opacity-60">
                          {product.weight || "250g"} · {inr(product.price)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="opacity-45 transition-opacity hover:opacity-100"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div
                        className="inline-flex items-center rounded-full border bg-white px-1.5 py-0.5 font-mono text-[11px]"
                        style={{ borderColor: `${PALETTE.olive}33` }}
                      >
                        <button
                          type="button"
                          onClick={() => setQty(product.id, qty - 1)}
                          aria-label="Decrease quantity"
                          className="px-1 opacity-60 hover:opacity-100"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="w-5 text-center font-semibold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(product.id, qty + 1)}
                          disabled={qty >= 20}
                          aria-label="Increase quantity"
                          className="px-1 opacity-60 hover:opacity-100 disabled:opacity-30"
                        >
                          <Plus size={10} />
                        </button>
                      </div>

                      <span className="font-mono text-xs font-semibold">
                        {inr(product.price * qty)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary & Checkout Trigger */}
        {cartItems.length > 0 && (
          <div
            className="border-t bg-white p-4"
            style={{ borderColor: `${PALETTE.olive}26` }}
          >
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between opacity-75">
                <span>Subtotal</span>
                <span className="font-mono">{inr(subtotal)}</span>
              </div>
              <div className="flex justify-between opacity-75">
                <span>Shipping</span>
                <span className="font-mono">
                  {shipping === 0 ? "FREE" : inr(shipping)}
                </span>
              </div>
              <div
                className="flex justify-between border-t pt-2 text-sm font-semibold"
                style={{ borderColor: `${PALETTE.olive}1F` }}
              >
                <span>Total</span>
                <span className="font-mono">{inr(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate("/checkout");
              }}
              className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 font-mono text-xs uppercase tracking-wider transition-opacity hover:opacity-90"
              style={{
                backgroundColor: PALETTE.olive,
                color: PALETTE.cream,
              }}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}