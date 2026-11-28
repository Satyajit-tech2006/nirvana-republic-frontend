import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  MapPin,
  User,
  LogOut,
  Truck,
  ExternalLink,
  Plus,
  Trash2,
  Edit2,
  Clock,
  X,
  ShieldCheck,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";
import ENDPOINTS from "@/lib/endpoints";
import { useAuth } from "@/context/AuthContext";
import { inr } from "@/lib/format";
import { SEO } from "@/components/SEO";

const PALETTE = {
  olive: "#4D694E",
  cream: "#FFF3D5",
  forest: "#324633",
  amber: "#C87A3E",
  charcoal: "#1E261F",
} as const;

const SERIF = "font-['Fraunces',ui-serif,Georgia,serif]";

interface OrderItem {
  product: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  weightGrams?: number;
  quantity: number;
  lineTotal: number;
}

interface Order {
  _id: string;
  orderNumber?: string;
  items: OrderItem[];
  shippingAddress: {
    name: string;
    phone: string;
    street: string;
    locality?: string;
    city: string;
    state: string;
    postalCode: string;
  };
  itemsSubtotal: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  gatewayPaymentId?: string;
  orderStatus:
    | "pending"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled";
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  createdAt: string;
}

interface Address {
  _id: string;
  street: string;
  locality?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  phone: string;
  isDefault: boolean;
}

const emptyAddressState = {
  street: "",
  locality: "",
  city: "",
  state: "",
  postalCode: "",
  phone: "",
  isDefault: false,
};

const PERMISSION_LABELS: Record<string, string> = {
  MANAGE_PRODUCTS: "Catalog Manager",
  MANAGE_INVENTORY: "Inventory Master",
  MANAGE_JOURNALS: "Editorial Publisher",
  MANAGE_ORDERS: "Fulfillment Agent",
  MANAGE_USERS: "User Management",
};

export default function AccountPage() {
  const { user, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<
    "orders" | "addresses" | "profile"
  >("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [submittingAddress, setSubmittingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState(emptyAddressState);

  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileUpdating, setProfileUpdating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
    if (user) {
      setProfileName(user.name || "");
      setProfilePhone(user.phone || "");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    let isMounted = true;

    const fetchOrders = async () => {
      if (!user) return;
      setLoadingOrders(true);
      try {
        const { data } = await api.get(ENDPOINTS.ORDERS.MY_ORDERS);
        const orderList = data?.data?.orders || data?.data || [];
        if (isMounted) {
          setOrders(Array.isArray(orderList) ? orderList : []);
        }
      } catch (err) {
        console.error("Failed to load user orders:", err);
        if (isMounted) setOrders([]);
      } finally {
        if (isMounted) setLoadingOrders(false);
      }
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const fetchUserProfile = async () => {
    setLoadingAddresses(true);
    try {
      const { data } = await api.get(ENDPOINTS.AUTH.ME);
      const userAddresses =
        data?.data?.addresses || data?.data?.user?.addresses || [];
      setAddresses(Array.isArray(userAddresses) ? userAddresses : []);
    } catch (err) {
      console.error("Failed to load user profile:", err);
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Signed out");
      navigate("/");
    } catch {
      navigate("/");
    }
  };

  const handleOpenAddModal = () => {
    setEditingAddressId(null);
    setAddressForm(emptyAddressState);
    setShowAddressModal(true);
  };

  const handleOpenEditModal = (addr: Address) => {
    setEditingAddressId(addr._id);
    setAddressForm({
      street: addr.street,
      locality: addr.locality || "",
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      phone: addr.phone,
      isDefault: addr.isDefault,
    });
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPhone = addressForm.phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Enter a valid 10-digit Indian mobile number");
      return;
    }

    if (!/^\d{6}$/.test(addressForm.postalCode.trim())) {
      toast.error("Enter a valid 6-digit PIN code");
      return;
    }

    const sanitizedPayload = {
      street: addressForm.street.trim(),
      locality: addressForm.locality.trim(),
      city: addressForm.city.trim(),
      state: addressForm.state.trim(),
      postalCode: addressForm.postalCode.trim(),
      phone: cleanPhone,
      isDefault: addressForm.isDefault,
    };

    setSubmittingAddress(true);
    try {
      if (editingAddressId) {
        const { data } = await api.put(
          ENDPOINTS.AUTH.UPDATE_ADDRESS(editingAddressId),
          sanitizedPayload
        );
        const updatedList =
          data?.data?.addresses || data?.data?.user?.addresses || data?.data;
        if (Array.isArray(updatedList)) {
          setAddresses(updatedList);
        } else {
          setAddresses((prev) =>
            prev.map((a) =>
              a._id === editingAddressId
                ? { ...a, ...sanitizedPayload }
                : sanitizedPayload.isDefault
                ? { ...a, isDefault: false }
                : a
            )
          );
        }
        toast.success("Delivery address updated");
      } else {
        const { data } = await api.post(
          ENDPOINTS.AUTH.ADD_ADDRESS,
          sanitizedPayload
        );
        const updatedList = data?.data?.addresses || data?.data || [];
        if (Array.isArray(updatedList)) {
          setAddresses(updatedList);
        } else {
          setAddresses((prev) => [
            ...prev.map((a) =>
              sanitizedPayload.isDefault ? { ...a, isDefault: false } : a
            ),
            data?.data || { ...sanitizedPayload, _id: Date.now().toString() },
          ]);
        }
        toast.success("Delivery address added");
      }
      setShowAddressModal(false);
      setAddressForm(emptyAddressState);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save address");
    } finally {
      setSubmittingAddress(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    try {
      const { data } = await api.patch(
        ENDPOINTS.AUTH.SET_DEFAULT_ADDRESS(addressId)
      );
      const updatedList =
        data?.data?.addresses || data?.data?.user?.addresses || data?.data;

      if (Array.isArray(updatedList)) {
        setAddresses(updatedList);
      } else {
        setAddresses((prev) =>
          prev.map((a) => ({
            ...a,
            isDefault: a._id === addressId,
          }))
        );
      }
      toast.success("Default address updated");
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to set default address"
      );
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      const { data } = await api.delete(
        ENDPOINTS.AUTH.DELETE_ADDRESS(addressId)
      );
      const updatedList = data?.data?.addresses || data?.data;
      if (Array.isArray(updatedList)) {
        setAddresses(updatedList);
      } else {
        setAddresses((prev) => prev.filter((a) => a._id !== addressId));
      }
      toast.success("Address removed");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to delete address");
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileUpdating(true);
    try {
      await api.patch(ENDPOINTS.AUTH.UPDATE_PROFILE, {
        name: profileName.trim(),
        phone: profilePhone.trim(),
      });
      toast.success("Profile updated");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update profile");
    } finally {
      setProfileUpdating(false);
    }
  };

  const getOrderStatusDisplay = (status: Order["orderStatus"]) => {
    switch (status) {
      case "confirmed":
        return {
          label: "Confirmed",
          dotColor: PALETTE.olive,
          bg: `${PALETTE.olive}15`,
          color: PALETTE.olive,
        };
      case "processing":
        return {
          label: "Preparing",
          dotColor: PALETTE.amber,
          bg: `${PALETTE.amber}18`,
          color: PALETTE.amber,
        };
      case "shipped":
        return {
          label: "In Transit",
          dotColor: PALETTE.olive,
          bg: `${PALETTE.olive}20`,
          color: PALETTE.forest,
        };
      case "delivered":
        return {
          label: "Delivered",
          dotColor: PALETTE.cream,
          bg: PALETTE.olive,
          color: PALETTE.cream,
        };
      case "cancelled":
        return {
          label: "Cancelled",
          dotColor: "#6B7280",
          bg: "#F3F4F6",
          color: "#4B5563",
        };
      default:
        return {
          label: "Pending Payment",
          dotColor: PALETTE.amber,
          bg: `${PALETTE.amber}15`,
          color: PALETTE.charcoal,
        };
    }
  };

  const getPaymentBadge = (status: Order["paymentStatus"]) => {
    switch (status) {
      case "paid":
        return { label: "Paid", color: PALETTE.olive, bg: `${PALETTE.olive}15` };
      case "failed":
        return { label: "Failed", color: "#B91C1C", bg: "#FEE2E2" };
      case "refunded":
        return { label: "Refunded", color: "#374151", bg: "#E5E7EB" };
      default:
        return {
          label: "Unpaid",
          color: PALETTE.amber,
          bg: `${PALETTE.amber}18`,
        };
    }
  };

  if (authLoading || !user) {
    return (
      <div
        className="flex min-h-[60vh] flex-col items-center justify-center gap-3 py-16 text-center"
        style={{ backgroundColor: PALETTE.cream, color: PALETTE.charcoal }}
      >
        <div
          className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
          style={{ borderColor: `${PALETTE.olive}40`, borderTopColor: PALETTE.olive }}
        />
        <p className="font-mono text-[10.5px] uppercase tracking-widest opacity-65">
          Loading account...
        </p>
      </div>
    );
  }

  const userPermissions = Array.isArray(user.permissions)
    ? user.permissions
    : [];
  const isSuperAdmin = user.role === "admin" && userPermissions.length >= 5;

  return (
    <div
      className="min-h-[75vh] w-full antialiased"
      style={{ backgroundColor: PALETTE.cream, color: PALETTE.charcoal }}
    >
      <SEO
        title="My Account & Orders — Nirvana Republic"
        description="Manage your orders, delivery addresses, and account profile."
        canonical="/account"
      />

      {/* Account Header Banner */}
      <section
        className="w-full"
        style={{ backgroundColor: PALETTE.olive, color: PALETTE.cream }}
      >
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-80">
              {user.role === "admin" ? "Staff & Member Account" : "Member Account"}
            </span>
            <h1 className={`${SERIF} mt-1 text-2xl font-normal sm:text-3xl`}>
              {user.name}
            </h1>
            <p className="mt-0.5 font-mono text-xs opacity-80">{user.email}</p>

            {user.role === "admin" && userPermissions.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-wider opacity-80">
                  <ShieldCheck size={12} /> Access:
                </span>
                {isSuperAdmin ? (
                  <span
                    className="rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider"
                    style={{
                      backgroundColor: PALETTE.cream,
                      color: PALETTE.olive,
                    }}
                  >
                    Super Admin
                  </span>
                ) : (
                  userPermissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider"
                      style={{ borderColor: `${PALETTE.cream}40` }}
                    >
                      {PERMISSION_LABELS[perm] || perm.replace("MANAGE_", "")}
                    </span>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {user.role === "admin" && (
              <Link
                to="/admin"
                className="rounded-full px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: PALETTE.cream,
                  color: PALETTE.olive,
                }}
              >
                Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors hover:bg-white/10"
              style={{ borderColor: `${PALETTE.cream}4D` }}
            >
              <LogOut size={12} strokeWidth={1.5} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Tabs */}
        <nav
          aria-label="Account Tabs"
          className="flex gap-5 overflow-x-auto border-b font-mono text-[11px] uppercase tracking-wider scrollbar-none sm:gap-7"
          style={{ borderColor: `${PALETTE.olive}26` }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`relative flex items-center gap-1.5 whitespace-nowrap pb-2.5 transition-opacity ${
              activeTab === "orders"
                ? "font-semibold opacity-100"
                : "opacity-55 hover:opacity-100"
            }`}
          >
            <Package size={14} strokeWidth={1.5} />
            <span>Orders ({orders.length})</span>
            {activeTab === "orders" && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px]"
                style={{ backgroundColor: PALETTE.olive }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("addresses")}
            className={`relative flex items-center gap-1.5 whitespace-nowrap pb-2.5 transition-opacity ${
              activeTab === "addresses"
                ? "font-semibold opacity-100"
                : "opacity-55 hover:opacity-100"
            }`}
          >
            <MapPin size={14} strokeWidth={1.5} />
            <span>Addresses ({addresses.length})</span>
            {activeTab === "addresses" && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px]"
                style={{ backgroundColor: PALETTE.olive }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`relative flex items-center gap-1.5 whitespace-nowrap pb-2.5 transition-opacity ${
              activeTab === "profile"
                ? "font-semibold opacity-100"
                : "opacity-55 hover:opacity-100"
            }`}
          >
            <User size={14} strokeWidth={1.5} />
            <span>Profile</span>
            {activeTab === "profile" && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px]"
                style={{ backgroundColor: PALETTE.olive }}
              />
            )}
          </button>
        </nav>

        {/* TAB 1: Orders */}
        {activeTab === "orders" && (
          <section className="mt-5 space-y-4">
            {loadingOrders ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="space-y-3 rounded-xl border bg-white p-4"
                    style={{ borderColor: `${PALETTE.olive}20` }}
                  >
                    <div className="h-3 w-1/3 animate-pulse rounded bg-black/5" />
                    <div className="h-14 w-full animate-pulse rounded bg-black/5" />
                  </div>
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div
                className="my-6 flex flex-col items-center justify-center rounded-2xl border border-dashed bg-white/60 px-4 py-12 text-center"
                style={{ borderColor: `${PALETTE.olive}33` }}
              >
                <div
                  className="mb-3 grid h-10 w-10 place-items-center rounded-full"
                  style={{
                    backgroundColor: `${PALETTE.olive}15`,
                    color: PALETTE.olive,
                  }}
                >
                  <Package size={18} strokeWidth={1.5} />
                </div>
                <h2 className={`${SERIF} text-xl font-normal`}>No orders yet</h2>
                <p className="mt-1 max-w-xs text-xs opacity-70">
                  Once you place an order, you can track its payment and delivery status here.
                </p>
                <Link
                  to="/shop"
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
              orders.map((order) => {
                const statusInfo = getOrderStatusDisplay(order.orderStatus);
                const payBadge = getPaymentBadge(order.paymentStatus);

                return (
                  <div
                    key={order._id}
                    className="overflow-hidden rounded-2xl border bg-white shadow-2xs"
                    style={{ borderColor: `${PALETTE.olive}26` }}
                  >
                    {/* Order Top Bar */}
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 font-mono text-[11px]"
                      style={{
                        borderColor: `${PALETTE.olive}1A`,
                        backgroundColor: `${PALETTE.olive}08`,
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          {order.orderNumber ||
                            `#${order._id.slice(-8).toUpperCase()}`}
                        </span>
                        <span className="opacity-30">·</span>
                        <span className="opacity-65">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-wider"
                          style={{
                            backgroundColor: payBadge.bg,
                            color: payBadge.color,
                          }}
                        >
                          {payBadge.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wider"
                          style={{
                            backgroundColor: statusInfo.bg,
                            color: statusInfo.color,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: statusInfo.dotColor }}
                          />
                          {statusInfo.label}
                        </span>
                        <span className="text-xs font-semibold sm:text-sm">
                          {inr(order.totalAmount)}
                        </span>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div
                      className="divide-y p-4"
                      style={{ borderColor: `${PALETTE.olive}14` }}
                    >
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border bg-[#FAF8F5] p-1"
                              style={{ borderColor: `${PALETTE.olive}1F` }}
                            >
                              <img
                                src={
                                  item.image ||
                                  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80"
                                }
                                alt={item.name}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div>
                              <Link
                                to={`/product/${item.slug}`}
                                className={`${SERIF} line-clamp-1 text-sm hover:underline`}
                              >
                                {item.name}
                              </Link>
                              <p className="mt-0.5 font-mono text-[10.5px] opacity-60">
                                {item.weightGrams
                                  ? `${item.weightGrams}g · `
                                  : ""}
                                Qty: {item.quantity}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold">
                            {inr(item.lineTotal || item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Bottom Info & Tracking Bar */}
                    <div
                      className="flex flex-col items-start justify-between gap-2 border-t px-4 py-3 text-[11px] sm:flex-row sm:items-center"
                      style={{
                        borderColor: `${PALETTE.olive}1A`,
                        backgroundColor: `${PALETTE.olive}05`,
                      }}
                    >
                      <div className="max-w-md opacity-75">
                        <span className="font-mono font-semibold uppercase tracking-wider">
                          Ship To:{" "}
                        </span>
                        <span>
                          {order.shippingAddress.name},{" "}
                          {order.shippingAddress.street},{" "}
                          {order.shippingAddress.city},{" "}
                          {order.shippingAddress.state} -{" "}
                          {order.shippingAddress.postalCode}
                        </span>
                        {order.gatewayPaymentId && (
                          <span className="mt-0.5 flex items-center gap-1 font-mono text-[10px] opacity-75">
                            <CreditCard size={10} /> Payment ID:{" "}
                            {order.gatewayPaymentId}
                          </span>
                        )}
                      </div>

                      {order.trackingNumber ? (
                        <div
                          className="flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 font-mono text-[10.5px]"
                          style={{ borderColor: `${PALETTE.olive}26` }}
                        >
                          <Truck
                            size={12}
                            style={{ color: PALETTE.olive }}
                          />
                          <span>
                            {order.courierName || "Courier"}:{" "}
                            {order.trackingNumber}
                          </span>
                          {order.trackingUrl && (
                            <a
                              href={order.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-1 inline-flex items-center hover:underline"
                              style={{ color: PALETTE.olive }}
                            >
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="flex items-center gap-1.5 font-mono text-[10.5px] opacity-65">
                          <Clock size={11} style={{ color: PALETTE.olive }} />
                          {order.paymentStatus === "paid"
                            ? "Order confirmed — preparing for dispatch"
                            : "Awaiting payment confirmation"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* TAB 2: Saved Addresses */}
        {activeTab === "addresses" && (
          <section className="mt-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className={`${SERIF} text-xl font-normal`}>
                Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-mono text-[10.5px] uppercase tracking-wider transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: PALETTE.olive,
                  color: PALETTE.cream,
                }}
              >
                <Plus size={13} strokeWidth={1.5} />
                <span>Add Address</span>
              </button>
            </div>

            {loadingAddresses ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="space-y-2 rounded-xl border bg-white p-4"
                    style={{ borderColor: `${PALETTE.olive}20` }}
                  >
                    <div className="h-3 w-1/3 animate-pulse rounded bg-black/5" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-black/5" />
                  </div>
                ))}
              </div>
            ) : addresses.length === 0 ? (
              <div
                className="my-6 flex flex-col items-center justify-center rounded-2xl border border-dashed bg-white/60 p-10 text-center"
                style={{ borderColor: `${PALETTE.olive}33` }}
              >
                <div
                  className="mb-2.5 grid h-10 w-10 place-items-center rounded-full"
                  style={{
                    backgroundColor: `${PALETTE.olive}15`,
                    color: PALETTE.olive,
                  }}
                >
                  <MapPin size={18} strokeWidth={1.5} />
                </div>
                <p className={`${SERIF} text-lg`}>No saved addresses</p>
                <p className="mt-1 text-xs opacity-65">
                  Save a delivery address for faster checkout.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {addresses.map((addr) => (
                  <div
                    key={addr._id}
                    className="flex flex-col justify-between rounded-xl border bg-white p-4 shadow-2xs"
                    style={{ borderColor: `${PALETTE.olive}26` }}
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        {addr.isDefault ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider"
                            style={{
                              backgroundColor: `${PALETTE.olive}15`,
                              color: PALETTE.olive,
                            }}
                          >
                            <CheckCircle2 size={10} /> Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(addr._id)}
                            className="font-mono text-[10px] uppercase tracking-wider underline underline-offset-2 opacity-75 hover:opacity-100"
                            style={{ color: PALETTE.olive }}
                          >
                            Set as Default
                          </button>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(addr)}
                            className="p-1 opacity-55 transition-opacity hover:opacity-100"
                            title="Edit Address"
                          >
                            <Edit2 size={13} strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr._id)}
                            className="p-1 opacity-55 transition-opacity hover:text-[#C87A3E] hover:opacity-100"
                            title="Delete Address"
                          >
                            <Trash2 size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed">
                        {addr.street}
                        {addr.locality ? `, ${addr.locality}` : ""}
                      </p>
                      <p className="text-xs">
                        {addr.city}, {addr.state} - {addr.postalCode}
                      </p>
                      <p className="mt-2 font-mono text-[11px] opacity-65">
                        Phone: {addr.phone}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: Profile */}
        {activeTab === "profile" && (
          <section
            className="mt-5 max-w-md rounded-2xl border bg-white p-5 shadow-2xs"
            style={{ borderColor: `${PALETTE.olive}26` }}
          >
            <h2 className={`${SERIF} mb-4 text-xl font-normal`}>
              Personal Details
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-3.5">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                  style={{
                    borderColor: `${PALETTE.olive}26`,
                    backgroundColor: PALETTE.cream,
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full cursor-not-allowed rounded-lg border bg-black/5 px-3 py-2 font-mono text-xs opacity-60"
                  style={{ borderColor: `${PALETTE.olive}1A` }}
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none focus:border-[#4D694E]"
                  style={{
                    borderColor: `${PALETTE.olive}26`,
                    backgroundColor: PALETTE.cream,
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={profileUpdating}
                className="mt-2 w-full rounded-full py-2.5 font-mono text-xs uppercase tracking-wider transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: PALETTE.olive,
                  color: PALETTE.cream,
                }}
              >
                {profileUpdating ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>
        )}

        {/* Add / Edit Address Modal */}
        {showAddressModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
            <div
              className="relative w-full max-w-md rounded-2xl border bg-white p-5 shadow-2xl"
              style={{ borderColor: `${PALETTE.olive}26` }}
            >
              <div
                className="mb-3.5 flex items-center justify-between border-b pb-2.5"
                style={{ borderColor: `${PALETTE.olive}1A` }}
              >
                <h3 className={`${SERIF} text-lg font-normal`}>
                  {editingAddressId
                    ? "Edit Shipping Address"
                    : "Add Shipping Address"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="p-1 opacity-55 hover:opacity-100"
                >
                  <X size={15} strokeWidth={1.5} />
                </button>
              </div>

              <form onSubmit={handleSaveAddress} className="space-y-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.street}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, street: e.target.value })
                    }
                    placeholder="House / Flat No., Street"
                    className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                    style={{
                      borderColor: `${PALETTE.olive}26`,
                      backgroundColor: PALETTE.cream,
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                    Locality / Landmark
                  </label>
                  <input
                    type="text"
                    value={addressForm.locality}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        locality: e.target.value,
                      })
                    }
                    placeholder="Area or landmark"
                    className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                    style={{
                      borderColor: `${PALETTE.olive}26`,
                      backgroundColor: PALETTE.cream,
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.city}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, city: e.target.value })
                      }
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
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={addressForm.postalCode}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          postalCode: e.target.value,
                        })
                      }
                      placeholder="6-digit PIN"
                      className="w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.state}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          state: e.target.value,
                        })
                      }
                      placeholder="State"
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={addressForm.phone}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          phone: e.target.value,
                        })
                      }
                      placeholder="10-digit mobile"
                      className="w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none focus:border-[#4D694E]"
                      style={{
                        borderColor: `${PALETTE.olive}26`,
                        backgroundColor: PALETTE.cream,
                      }}
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-1 font-mono text-[11px]">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        isDefault: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 rounded accent-[#4D694E]"
                  />
                  Set as default delivery address
                </label>

                <div
                  className="flex justify-end gap-2 border-t pt-3.5"
                  style={{ borderColor: `${PALETTE.olive}1A` }}
                >
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(false)}
                    className="rounded-full border px-4 py-1.5 font-mono text-[10.5px] uppercase tracking-wider opacity-75 hover:opacity-100"
                    style={{ borderColor: `${PALETTE.olive}33` }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingAddress}
                    className="rounded-full px-5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider transition-opacity hover:opacity-90 disabled:opacity-50"
                    style={{
                      backgroundColor: PALETTE.olive,
                      color: PALETTE.cream,
                    }}
                  >
                    {submittingAddress
                      ? "Saving..."
                      : editingAddressId
                      ? "Update Address"
                      : "Save Address"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}