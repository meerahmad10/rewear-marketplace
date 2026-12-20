import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Users,
  Package,
  DollarSign,
  BookOpen,
  Trash2,
  Edit
} from "lucide-react";
import { useAdminOverview, useUpdateSellerOrderStatus } from "../hooks/useSeller";
import { usePatchProduct, useDeleteProduct } from "../hooks/useProducts";
import { useCart } from "../context/CartContext";
import LoadingState from "../components/LoadingState";
import ErrorMessage from "../components/ErrorMessage";
import StockBar from "../components/StockBar";

export default function AdminDashboard() {
  const { showToast } = useCart();
  const { data, isLoading, isError, error, refetch } = useAdminOverview(true);
  const patchProduct = usePatchProduct();
  const deleteProduct = useDeleteProduct();
  const updateOrderStatus = useUpdateSellerOrderStatus();

  if (isLoading) {
    return <LoadingState message="Loading platform administration console..." />;
  }

  if (isError || !data) {
    return (
      <div className="container" style={{ paddingTop: "3rem" }}>
        <ErrorMessage
          message={error?.message || "Failed to load admin overview."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const { metrics, products = [], orders = [] } = data;

  const handleToggleProduct = async (p) => {
    const nextStatus = p.status === "available" ? "sold" : "available";
    const partialData =
      nextStatus === "sold"
        ? { status: "sold", quantity: 0 }
        : { status: "available", quantity: Math.max(p.quantity || 1, 1) };
    try {
      await patchProduct.mutateAsync({ id: p.id, partialData });
      refetch();
      showToast(`Updated "${p.title}" to ${nextStatus}.`, "success");
    } catch (err) {
      showToast(err.message || "Moderation update failed.", "error");
    }
  };

  const handleDeleteProduct = async (p) => {
    try {
      await deleteProduct.mutateAsync(p.id);
      refetch();
      showToast(`Removed listing "${p.title}".`, "info");
    } catch (err) {
      showToast(err.message || "Could not delete listing.", "error");
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      await updateOrderStatus.mutateAsync({ orderId, status });
      refetch();
      showToast(`Order moved to ${status}.`, "success");
    } catch (err) {
      showToast(err.message || "Could not update order status.", "error");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "5rem" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "2rem"
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              background: "var(--color-primary-light)",
              color: "var(--color-primary)",
              padding: "0.25rem 0.7rem",
              borderRadius: "999px",
              fontSize: "0.75rem",
              fontWeight: 700,
              marginBottom: "0.5rem"
            }}
          >
            <ShieldCheck size={14} /> PLATFORM GOVERNANCE
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700 }}>
            Admin Moderation & Analytics
          </h1>
        </div>
      </div>

      {/* Metrics Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1.2rem",
          marginBottom: "2.5rem"
        }}
      >
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", padding: "1.35rem", borderRadius: "var(--radius-md)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "0.4rem" }}>
            <span>Community Accounts</span>
            <Users size={17} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.7rem", fontWeight: 700 }}>{metrics.totalUsers}</div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            {metrics.buyersCount} Buyers &bull; {metrics.sellersCount} Sellers
          </div>
        </div>

        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", padding: "1.35rem", borderRadius: "var(--radius-md)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "0.4rem" }}>
            <span>Catalog Listings</span>
            <Package size={17} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.7rem", fontWeight: 700 }}>{metrics.totalProducts}</div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            {metrics.activeProducts} active in stock
          </div>
        </div>

        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", padding: "1.35rem", borderRadius: "var(--radius-md)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "0.4rem" }}>
            <span>Books Collection</span>
            <BookOpen size={17} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.7rem", fontWeight: 700 }}>{metrics.booksCount}</div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            Pre-loved library titles
          </div>
        </div>

        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", padding: "1.35rem", borderRadius: "var(--radius-md)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "0.4rem" }}>
            <span>Platform GMV</span>
            <DollarSign size={17} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.7rem", fontWeight: 700, color: "var(--color-primary)" }}>
            Rs. {Number(metrics.grossMerchandiseValue || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            Across {metrics.totalOrders} orders
          </div>
        </div>
      </div>

      {/* Global Catalog Moderation */}
      <div style={{ marginBottom: "3rem" }}>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.45rem", fontWeight: 700, marginBottom: "1rem" }}>
          All Marketplace Listings ({products.length})
        </h2>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)",
            overflowX: "auto",
            maxHeight: "480px",
            overflowY: "auto"
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.88rem" }}>
            <thead>
              <tr style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.78rem", textTransform: "uppercase" }}>
                <th style={{ padding: "0.8rem 1rem" }}>Code</th>
                <th style={{ padding: "0.8rem 1rem" }}>Listing</th>
                <th style={{ padding: "0.8rem 1rem" }}>Dept / Cat</th>
                <th style={{ padding: "0.8rem 1rem" }}>Seller</th>
                <th style={{ padding: "0.8rem 1rem" }}>Price</th>
                <th style={{ padding: "0.8rem 1rem" }}>Stock</th>
                <th style={{ padding: "0.8rem 1rem", textAlign: "right" }}>Moderate</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const isAvailable = p.status === "available" && p.quantity > 0;
                return (
                  <tr key={p.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 700, fontSize: "0.78rem" }}>
                      {p.productCode}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <Link to={`/products/${p.id}`} style={{ fontWeight: 600, color: "var(--text-main)" }}>
                        {p.title}
                      </Link>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      {p.category} {p.gender ? `(${p.gender})` : ""}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>{p.sellerName}</td>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 700 }}>
                      Rs. {Number(p.price).toLocaleString()}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <StockBar quantity={p.quantity} initialQuantity={p.initialQuantity} compact />
                    </td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: "0.35rem" }}>
                        <button
                          type="button"
                          onClick={() => handleToggleProduct(p)}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: "0.73rem", padding: "0.25rem 0.55rem" }}
                        >
                          {isAvailable ? "Mark Sold" : "Enable"}
                        </button>
                        <Link
                          to={`/seller/products/${p.id}/edit`}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "0.3rem 0.45rem" }}
                          title="Edit Listing"
                        >
                          <Edit size={13} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="btn btn-danger-outline btn-sm"
                          style={{ padding: "0.3rem 0.45rem" }}
                          title="Remove Listing"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Platform Orders */}
      <div>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.45rem", fontWeight: 700, marginBottom: "1rem" }}>
          Recent Platform Orders ({orders.length})
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {orders.map((o) => (
            <div
              key={o.id}
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius-md)",
                padding: "1rem 1.25rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem"
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>
                  Order #{o.orderNumber} &bull; {o.buyerDetails?.name} ({o.buyerDetails?.city})
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  {new Date(o.orderDate).toLocaleDateString()} &bull; Payment:{" "}
                  {o.payment?.method || "COD"} &bull; {o.items?.length || 0} items
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                  Rs. {Number(o.totalAmount).toLocaleString()}
                </span>
                {o.status === "Cancelled" ? (
                  <span className="badge badge-status-sold">Cancelled</span>
                ) : (
                  <select
                    className="form-select"
                    value={o.status}
                    onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                    style={{ width: "auto", padding: "0.28rem 0.65rem", fontSize: "0.8rem", fontWeight: 600 }}
                  >
                    {["Placed", "Processing", "Shipped", "Completed"].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
