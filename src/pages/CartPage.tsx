import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Trash2,
  ShieldCheck,
  Truck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { inr } from "@/lib/format";
import { useStore } from "@/lib/store";
import { QuantityStepper } from "@/components/QuantityStepper";
import { SEO } from "@/components/SEO";

const PALETTE = {
  olive: "#4D694E",
  cream: "#FFF3D5",
  forest: "#324633",
  amber: "#C87A3E",
  charcoal: "#1E261F",
} as const;

const SERIF = "font-['Fraunces',ui-serif,Georgia,serif]";
const FREE_SHIPPING_THRESHOLD = 799;

export default function CartPage() {
  const { cartItems, setQty, removeFromCart, subtotal, shipping, clearCart } =
    useStore();
  const navigate = useNavigate();

  const freeShippingGap = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPercent = Math.min(
    100,
    (subtotal / FREE_SHIPPING_THRESHOLD) * 100
  );
  const totalAmount = subtotal + shipping;

  return (
    <div
      className="min-h-[70vh] w-full antialiased"
      style={{ backgroundColor: PALETTE.cream, color: PALETTE.charcoal }}
    >
      <SEO
        title="Shopping Bag — Nirvana Republic"
        description="Review your selected wellness essentials before secure checkout."
        canonical="/cart"
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Bar */}
        <div className="mb-4 flex items-center justify-between">
          <Link
            to="/shop"
            className="group inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider opacity-70 transition-opacity hover:opacity-100"
          >
            <ArrowLeft
              size={13}
              strokeWidth={1.5}
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            />
            <span>Continue Shopping</span>
          </Link>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="font-mono text-[10.5px] uppercase tracking-wider opacity-65 transition-colors hover:text-[#C87A3E] hover:opacity-100"
            >
              Clear Bag
            </button>
          )}
        </div>

        {/* Header */}
        <header
          className="border-b pb-4"
          style={{ borderColor: `${PALETTE.olive}26` }}
        >
          <div className="flex items-center gap-1.5">
            <Sparkles size={12} style={{ color: PALETTE.amber }} />
            <span
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: PALETTE.amber }}
            >
              Shopping Bag
            </span>
          </div>
          <h1 className={`${SERIF} mt-1 text-2xl font-normal sm:text-3xl`}>
            Review Your Order
          </h1>
        </header>

        {cartItems.length === 0 ? (
          /* Empty State */
          <div
            className="my-8 flex flex-col items-center justify-center rounded-2xl border border-dashed bg-white/60 px-4 py-14 text-center"
            style={{ borderColor: `${PALETTE.olive}33` }}
          >
            <div
              className="mb-3 grid h-11 w-11 place-items-center rounded-full"
              style={{
                backgroundColor: `${PALETTE.olive}15`,
                color: PALETTE.olive,
              }}
            >
              <ShoppingBag size={20} strokeWidth={1.5} />
            </div>
            <h2 className={`${SERIF} text-xl font-normal`}>
              Your bag is empty
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-relaxed opacity-70">
              Explore our curated botanical formulations and everyday wellness essentials.
            </p>
            <Link
              to="/shop"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2 font-mono text-[11px] uppercase tracking-wider transition-opacity hover:opacity-90"
              style={{ backgroundColor: PALETTE.olive, color: PALETTE.cream }}
            >
              <span>Browse Catalog</span>
              <ArrowRight size={12} strokeWidth={1.5} />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Left Column: Free Shipping Meter & Items */}
            <section className="space-y-4 lg:col-span-8">
              {/* Free Delivery Meter */}
              <div
                className="space-y-1.5 rounded-xl border bg-white p-3.5 shadow-2xs"
                style={{ borderColor: `${PALETTE.olive}26` }}
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <div className="flex items-center gap-2">
                    <Truck
                      size={14}
                      strokeWidth={1.5}
                      style={{ color: PALETTE.olive }}
                    />
                    <span>
                      {freeShippingGap > 0
                        ? `Add ${inr(freeShippingGap)} more for complimentary delivery`
                        : "Complimentary standard delivery unlocked"}
                    </span>
                  </div>
                  <span
                    className="font-semibold"
                    style={{ color: PALETTE.olive }}
                  >
                    {Math.round(progressPercent)}%
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: `${PALETTE.olive}1A` }}
                >
                  <div
                    className="h-full transition-all duration-300 ease-out"
                    style={{
                      width: `${progressPercent}%`,
                      backgroundColor: PALETTE.olive,
                    }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div
                className="divide-y overflow-hidden rounded-2xl border bg-white shadow-2xs"
                style={{ borderColor: `${PALETTE.olive}26` }}
              >
                {cartItems.map(({ product, qty }) => {
                  const productId = product._id || product.id || "";
                  const displayImage =
                    product.image ||
                    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80";
                  const displayWeight =
                    product.weight ||
                    (product.weightGrams ? `${product.weightGrams}g` : "250g");

                  return (
                    <div
                      key={productId}
                      className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-black/[0.015] sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        <Link
                          to={`/product/${product.slug}`}
                          className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-[#FAF8F5] p-1.5"
                          style={{ borderColor: `${PALETTE.olive}1F` }}
                        >
                          <img
                            src={displayImage}
                            alt={product.name}
                            className="h-full w-full object-contain"
                            loading="lazy"
                          />
                        </Link>
                        <div>
                          <Link
                            to={`/product/${product.slug}`}
                            className={`${SERIF} block text-base font-normal transition-colors hover:text-[#4D694E]`}
                          >
                            {product.name}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11px] opacity-65">
                            {displayWeight} · {inr(product.price)} each
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-between gap-4 border-t pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0"
                        style={{ borderColor: `${PALETTE.olive}1A` }}
                      >
                        <QuantityStepper
                          value={qty}
                          size="sm"
                          onChange={(n) => setQty(productId, n)}
                        />

                        <span className="min-w-[68px] text-right font-mono text-xs font-semibold sm:text-sm">
                          {inr(product.price * qty)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromCart(productId)}
                          className="p-1 opacity-50 transition-opacity hover:text-[#C87A3E] hover:opacity-100"
                          title="Remove item"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quality Guarantees Strip */}
              <div
                className="grid grid-cols-1 gap-3 rounded-xl border bg-white/70 p-3.5 text-[11px] opacity-80 sm:grid-cols-3"
                style={{ borderColor: `${PALETTE.olive}26` }}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={15}
                    className="shrink-0"
                    style={{ color: PALETTE.olive }}
                  />
                  <span>Lab tested for purity &amp; safety</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    size={15}
                    className="shrink-0"
                    style={{ color: PALETTE.olive }}
                  />
                  <span>Zero artificial additives or fillers</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck
                    size={15}
                    className="shrink-0"
                    style={{ color: PALETTE.olive }}
                  />
                  <span>Tracked doorstep delivery</span>
                </div>
              </div>
            </section>

            {/* Right Column: Order Summary */}
            <aside className="lg:col-span-4">
              <div
                className="sticky top-20 space-y-4 rounded-2xl border bg-white p-5 shadow-2xs"
                style={{ borderColor: `${PALETTE.olive}26` }}
              >
                <h2
                  className={`${SERIF} border-b pb-2.5 text-lg font-normal`}
                  style={{ borderColor: `${PALETTE.olive}1A` }}
                >
                  Order Summary
                </h2>

                <div className="space-y-2 font-mono text-xs">
                  <div className="flex justify-between opacity-75">
                    <span>Items Subtotal</span>
                    <span>{inr(subtotal)}</span>
                  </div>

                  <div className="flex justify-between opacity-75">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? "FREE" : inr(shipping)}</span>
                  </div>
                </div>

                <div
                  className="border-t pt-3"
                  style={{ borderColor: `${PALETTE.olive}26` }}
                >
                  <div className="flex items-baseline justify-between font-mono">
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      Total Payable
                    </span>
                    <span className="text-lg font-semibold">
                      {inr(totalAmount)}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] opacity-60">
                    Inclusive of all applicable taxes
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/checkout")}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 font-mono text-xs uppercase tracking-wider transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: PALETTE.olive,
                    color: PALETTE.cream,
                  }}
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight size={13} strokeWidth={1.5} />
                </button>

                <p className="text-center font-mono text-[10px] opacity-60">
                  Secured by Razorpay 256-bit encryption
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}