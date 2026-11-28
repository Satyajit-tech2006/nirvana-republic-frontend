import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  Loader2,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useAuth } from "@/context/AuthContext";
import { inr } from "@/lib/format";
import api from "@/lib/axios";
import ENDPOINTS from "@/lib/endpoints";
import { SEO } from "@/components/SEO";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const PALETTE = {
  olive: "#4D694E",
  cream: "#FFF3D5",
  forest: "#324633",
  amber: "#C87A3E",
  charcoal: "#1E261F",
} as const;

const SERIF = "font-['Fraunces',ui-serif,Georgia,serif]";

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { cartItems, subtotal, shipping, total, clearCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [processing, setProcessing] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [address, setAddress] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    street: "",
    locality: "",
    city: "",
    state: "",
    postalCode: "",
  });

  // Pre-fill saved default address if present on user profile
  useEffect(() => {
    if (!user) return;
    const savedList = (user as any)?.addresses;
    const defaultAddr = Array.isArray(savedList)
      ? savedList.find((a: any) => a.isDefault) || savedList[0]
      : null;

    setAddress((prev) => ({
      name: prev.name || defaultAddr?.name || user.name || "",
      phone: prev.phone || defaultAddr?.phone || (user as any).phone || "",
      street: prev.street || defaultAddr?.street || "",
      locality: prev.locality || defaultAddr?.locality || "",
      city: prev.city || defaultAddr?.city || "",
      state: prev.state || defaultAddr?.state || "",
      postalCode: prev.postalCode || defaultAddr?.postalCode || "",
    }));
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setAddress((prev) => ({ ...prev, [name]: value }));
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error("Please sign in to complete your order");
      navigate("/auth");
      return;
    }

    if (cartItems.length === 0) {
      toast.error("Your bag is empty");
      return;
    }

    const cleanPhone = address.phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Enter a valid 10-digit Indian mobile number");
      return;
    }

    if (!/^\d{6}$/.test(address.postalCode.trim())) {
      toast.error("Enter a valid 6-digit PIN code");
      return;
    }

    if (processing || verifying) return;
    setProcessing(true);

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        toast.error("Unable to load Razorpay payment gateway. Check your connection.");
        setProcessing(false);
        return;
      }

      // Send ONLY productId and quantity — backend calculates exact INR prices from MongoDB
      const payload = {
        items: cartItems.map(({ product, qty }) => ({
          productId: product.id,
          quantity: qty,
        })),
        shippingAddress: {
          name: address.name.trim(),
          phone: cleanPhone,
          street: address.street.trim(),
          locality: address.locality.trim(),
          city: address.city.trim(),
          state: address.state.trim(),
          postalCode: address.postalCode.trim(),
        },
      };

      const { data } = await api.post(ENDPOINTS.ORDERS.CREATE, payload);
      const orderData = data?.data?.order;
      const rzpConfig = data?.data?.razorpay;

      if (!orderData?._id || !rzpConfig?.orderId || !rzpConfig?.keyId) {
        throw new Error("Invalid order initialization response");
      }

      const options = {
        key: rzpConfig.keyId,
        amount: rzpConfig.amount,
        currency: rzpConfig.currency || "INR",
        name: "Nirvana Republic",
        description: `Order ${orderData.orderNumber}`,
        order_id: rzpConfig.orderId,
        prefill: {
          name: address.name.trim(),
          email: user.email,
          contact: cleanPhone,
        },
        theme: {
          color: PALETTE.olive,
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            toast("Payment cancelled");
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setVerifying(true);
          try {
            await api.post(ENDPOINTS.ORDERS.VERIFY_PAYMENT(orderData._id), {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            clearCart();
            toast.success("Payment verified! Order confirmed.");
            navigate("/orders");
          } catch (verifyErr: any) {
            toast.error(
              verifyErr?.response?.data?.message ||
                "Payment verification failed. Contact support if amount was debited."
            );
          } finally {
            setVerifying(false);
            setProcessing(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp: any) => {
        setProcessing(false);
        toast.error(resp?.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (err: any) {
      setProcessing(false);
      toast.error(
        err?.response?.data?.message || "Could not initialize checkout. Please try again."
      );
    }
  };

  if (cartItems.length === 0 && !verifying) {
    return (
      <div
        className="min-h-[60vh] px-4 py-16 text-center"
        style={{ backgroundColor: PALETTE.cream, color: PALETTE.charcoal }}
      >
        <h1 className={`${SERIF} text-2xl`}>Your bag is empty</h1>
        <p className="mt-1 text-xs opacity-70">
          Add wellness essentials to your bag before checking out.
        </p>
        <Link
          to="/shop"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2 font-mono text-xs uppercase tracking-wider"
          style={{ backgroundColor: PALETTE.olive, color: PALETTE.cream }}
        >
          <ArrowLeft size={13} /> Back to Shop
        </Link>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full antialiased"
      style={{ backgroundColor: PALETTE.cream, color: PALETTE.charcoal }}
    >
      <SEO
        title="Secure Checkout — Nirvana Republic"
        description="Complete your Nirvana Republic order securely via Razorpay."
        canonical="/checkout"
      />

      {/* Verification Overlay */}
      {verifying && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 p-4 text-center text-white backdrop-blur-xs">
          <Loader2 size={28} className="animate-spin text-[#FFF3D5]" />
          <p className={`${SERIF} mt-3 text-xl`}>Verifying Payment</p>
          <p className="mt-1 font-mono text-xs opacity-80">
            Confirming transaction signature with Razorpay. Please do not close this tab.
          </p>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div
          className="flex items-center justify-between border-b pb-3"
          style={{ borderColor: `${PALETTE.olive}26` }}
        >
          <div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider opacity-65 hover:opacity-100"
            >
              <ArrowLeft size={11} /> Continue Shopping
            </Link>
            <h1 className={`${SERIF} mt-1 text-2xl sm:text-3xl`}>Checkout</h1>
          </div>

          <div
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider"
            style={{ color: PALETTE.olive }}
          >
            <Lock size={12} />
            <span>256-Bit Encrypted</span>
          </div>
        </div>

        <form onSubmit={handlePayNow} className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Shipping Address */}
          <div className="lg:col-span-7">
            <div
              className="rounded-2xl border bg-white p-4 shadow-2xs sm:p-6"
              style={{ borderColor: `${PALETTE.olive}26` }}
            >
              <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: `${PALETTE.olive}1A` }}>
                <MapPin size={15} style={{ color: PALETTE.olive }} />
                <h2 className={`${SERIF} text-lg`}>Delivery Address</h2>
              </div>

              {!user && (
                <div
                  className="mt-4 flex items-center justify-between rounded-xl border p-3 text-xs"
                  style={{
                    borderColor: `${PALETTE.amber}40`,
                    backgroundColor: `${PALETTE.amber}12`,
                  }}
                >
                  <span>Sign in to place and track your order.</span>
                  <Link
                    to="/auth"
                    className="font-mono text-[10.5px] font-semibold uppercase underline"
                    style={{ color: PALETTE.olive }}
                  >
                    Sign In
                  </Link>
                </div>
              )}

              <div className="mt-4 space-y-3.5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      Recipient Name *
                    </label>
                    <input
                      type="text"
                      required
                      name="name"
                      value={address.name}
                      onChange={handleChange}
                      placeholder="Full name"
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      name="phone"
                      value={address.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      className="w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                    Street Address / House / Flat *
                  </label>
                  <input
                    type="text"
                    required
                    name="street"
                    value={address.street}
                    onChange={handleChange}
                    placeholder="House no., building, street"
                    className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                    style={{
                      borderColor: `${PALETTE.olive}26`,
                      backgroundColor: PALETTE.cream,
                    }}
                  />
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      Locality / Landmark
                    </label>
                    <input
                      type="text"
                      name="locality"
                      value={address.locality}
                      onChange={handleChange}
                      placeholder="Area or landmark"
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      name="postalCode"
                      value={address.postalCode}
                      onChange={handleChange}
                      placeholder="6-digit PIN"
                      className="w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      name="city"
                      value={address.city}
                      onChange={handleChange}
                      placeholder="City"
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      name="state"
                      value={address.state}
                      onChange={handleChange}
                      placeholder="State"
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5">
            <div
              className="rounded-2xl border bg-white p-4 shadow-2xs sm:p-6"
              style={{ borderColor: `${PALETTE.olive}26` }}
            >
              <h2 className={`${SERIF} border-b pb-3 text-lg`} style={{ borderColor: `${PALETTE.olive}1A` }}>
                Order Summary
              </h2>

              <ul className="divide-y py-2" style={{ borderColor: `${PALETTE.olive}1A` }}>
                {cartItems.map(({ product, qty }) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{product.name}</p>
                      <p className="font-mono text-[10px] opacity-60">
                        Qty {qty} × {inr(product.price)}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono font-semibold">
                      {inr(product.price * qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div
                className="mt-2 space-y-1.5 border-t pt-3 text-xs"
                style={{ borderColor: `${PALETTE.olive}1A` }}
              >
                <div className="flex justify-between opacity-75">
                  <span>Items Subtotal</span>
                  <span className="font-mono">{inr(subtotal)}</span>
                </div>
                <div className="flex justify-between opacity-75">
                  <span>Shipping</span>
                  <span className="font-mono">
                    {shipping === 0 ? "FREE" : inr(shipping)}
                  </span>
                </div>
                <div
                  className="flex justify-between border-t pt-2.5 text-base font-semibold"
                  style={{ borderColor: `${PALETTE.olive}26` }}
                >
                  <span>Total Payable</span>
                  <span className="font-mono">{inr(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing || verifying}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3 font-mono text-xs uppercase tracking-wider transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: PALETTE.olive,
                  color: PALETTE.cream,
                }}
              >
                {processing ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Initializing Razorpay...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} />
                    <span>Pay {inr(total)} Securely</span>
                  </>
                )}
              </button>

              <p className="mt-3 text-center font-mono text-[10px] opacity-60">
                UPI, Cards, NetBanking &amp; Wallets powered by Razorpay
              </p>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}