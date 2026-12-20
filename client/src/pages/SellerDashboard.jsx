import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle,
  Edit,
  Trash2,
  DollarSign,
  Package,
  CheckCircle2,
  TrendingUp
} from "lucide-react";
import {
  useSellerDashboard,
  useSellerOrders,
  useUpdateSellerOrderStatus
} from "../hooks/useSeller";
import { usePatchProduct, useDeleteProduct } from "../hooks/useProducts";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";
import ConfirmationModal from "../components/ConfirmationModal";
import StockBar from "../components/StockBar";

const SVG_FALLBACK =
  "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2280%22%20height%3D%2296%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2080%2096%22%3E%3Crect%20width%3D%2280%22%20height%3D%2296%22%20fill%3D%22%23f3f0e8%22%3E%3C%2Frect%3E%3C%2Fsvg%3E";

export default function SellerDashboard() {
  const { user } = useAuth();
  const { showToast } = useCart();
  const userId = user?.id || user?._id || "seller";

  const {
    data: dashboardData,
    isLoading,
    isError,
    error,
    refetch: refetchDashboard
  } = useSellerDashboard(userId);

  const { data: orders = [], refetch: refetchOrders } = useSellerOrders(userId);

  const patchMutation = usePatchProduct();
  const deleteMutation = useDeleteProduct();
  const orderStatusMutation = useUpdateSellerOrderStatus();

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      await orderStatusMutation.mutateAsync({ orderId, status: nextStatus });
      showToast(`Order status updated to ${nextStatus}.`, "success");
    } catch (err) {
      showToast(err.message || "Could not update order status.", "error");
    }
  };

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  const metrics = dashboardData?.metrics || {
    activeListings: 0,
    availableInventory: 0,
    totalSoldUnits: 0,
    totalRevenue: 0,
    totalListingsCount: 0
  };
  const products = dashboardData?.products || [];

  const handleRetry = () => {
    refetchDashboard();
    refetchOrders();
  };

  const handleToggleStatus = async (product) => {
    const newStatus = product.status === "available" ? "sold" : "available";
    const partialData =
      newStatus === "sold"
        ? { status: "sold", quantity: 0 }
        : { status: "available", quantity: Math.max(product.quantity || 1, 1) };

    try {
      await patchMutation.mutateAsync({ id: product.id, partialData });
      showToast(`Listing marked as ${newStatus}.`, "success");
    } catch (err) {
      showToast(err.message || "Failed to change listing status.", "error");
    }
  };

  const handleOpenDelete = (product) => {
    setProductToDelete(product);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    try {
      await deleteMutation.mutateAsync(productToDelete.id);
      showToast(`Listing "${productToDelete.title}" deleted.`, "info");
      setDeleteModalOpen(false);
      setProductToDelete(null);
    } catch (err) {
      showToast(err.message || "Failed to delete listing.", "error");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "5rem" }}>
      {/* Top Banner */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.5rem",
          marginBottom: "2rem"
        }}
      >
        <div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700 }}>
            Seller Hub
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
            Welcome, <strong>{user?.name}</strong>. Manage your inventory, track orders, and list
            new fashion drops.
          </p>
        </div>

        <Link to="/seller/products/new" className="btn btn-primary btn-lg">
          <PlusCircle size={18} /> Add New Listing
        </Link>
      </div>

      {isError && (
        <ErrorMessage
          message={error?.message || "Failed to load seller dashboard data."}
          onRetry={handleRetry}
        />
      )}

      {/* Analytics Metric Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1.25rem",
          marginBottom: "2.5rem"
        }}
      >
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            padding: "1.5rem",
            borderRadius: "var(--radius-md)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginBottom: "0.5rem"
            }}
          >
            <span>Active Listings</span>
            <Package size={18} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>{metrics.activeListings}</div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-light)" }}>Ready for purchase</div>
        </div>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            padding: "1.5rem",
            borderRadius: "var(--radius-md)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginBottom: "0.5rem"
            }}
          >
            <span>Available Inventory</span>
            <TrendingUp size={18} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>{metrics.availableInventory}</div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-light)" }}>
            Total items in stock
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            padding: "1.5rem",
            borderRadius: "var(--radius-md)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginBottom: "0.5rem"
            }}
          >
            <span>Sold Units</span>
            <CheckCircle2 size={18} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>{metrics.totalSoldUnits}</div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-light)" }}>Purchased by buyers</div>
        </div>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            padding: "1.5rem",
            borderRadius: "var(--radius-md)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginBottom: "0.5rem"
            }}
          >
            <span>Total Sales</span>
            <DollarSign size={18} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--color-primary)" }}>
            Rs. {Number(metrics.totalRevenue || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-light)" }}>Marketplace earnings</div>
        </div>
      </div>

      {/* Seller Inventory Management */}
      <div style={{ marginBottom: "3.5rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: "1.25rem"
          }}
        >
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", fontWeight: 700 }}>
            Your Listings ({products.length})
          </h2>
        </div>

        {isLoading ? (
          <LoadingState message="Loading your wardrobe listings..." />
        ) : products.length === 0 ? (
          <EmptyState
            title="You haven't listed any clothes yet"
            message="Start earning by uploading your first pre-owned fashion item."
            actionText="Create First Listing"
            actionLink="/seller/products/new"
          />
        ) : (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-md)",
              overflowX: "auto"
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: "0.9rem"
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "var(--bg-secondary)",
                    borderBottom: "1px solid var(--border-color)",
                    color: "var(--text-muted)",
                    fontSize: "0.82rem",
                    textTransform: "uppercase"
                  }}
                >
                  <th style={{ padding: "0.85rem 1rem" }}>Code</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Garment</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Category</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Size</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Price</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Stock Level</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Status</th>
                  <th style={{ padding: "0.85rem 1rem", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isAvailable = p.status === "available" && p.quantity > 0;
                  return (
                    <tr key={p.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 600, fontSize: "0.8rem" }}>
                        {p.productCode || p.id.slice(-6).toUpperCase()}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <div
                            style={{
                              width: "44px",
                              height: "54px",
                              borderRadius: "4px",
                              overflow: "hidden",
                              background: "var(--bg-secondary)",
                              flexShrink: 0
                            }}
                          >
                            <img
                              src={p.imageUrl || SVG_FALLBACK}
                              alt={p.title}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              onError={(e) => {
                                e.target.src = SVG_FALLBACK;
                              }}
                            />
                          </div>
                          <div>
                            <Link
                              to={`/products/${p.id}`}
                              style={{ fontWeight: 600, color: "var(--text-main)" }}
                            >
                              {p.title}
                            </Link>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                              {p.condition}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>{p.category}</td>
                      <td style={{ padding: "0.85rem 1rem" }}>{p.size}</td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>
                        Rs. {Number(p.price).toLocaleString()}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <StockBar
                          quantity={p.quantity}
                          initialQuantity={p.initialQuantity}
                          compact
                        />
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <span
                          className={`badge ${
                            isAvailable ? "badge-status-available" : "badge-status-sold"
                          }`}
                        >
                          {isAvailable ? "Available" : "Sold / Out"}
                        </span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", textAlign: "right" }}>
                        <div
                          style={{
                            display: "inline-flex",
                            gap: "0.4rem",
                            alignItems: "center"
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(p)}
                            disabled={patchMutation.isPending}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: "0.75rem", padding: "0.3rem 0.6rem" }}
                          >
                            {isAvailable ? "Mark Sold" : "Mark Available"}
                          </button>
                          <Link
                            to={`/seller/products/${p.id}/edit`}
                            className="btn btn-secondary btn-sm"
                            title="Edit Listing"
                            style={{ padding: "0.35rem 0.5rem" }}
                          >
                            <Edit size={14} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(p)}
                            className="btn btn-danger-outline btn-sm"
                            title="Delete Listing"
                            style={{ padding: "0.35rem 0.5rem" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Orders for this seller */}
      <div>
        <h2
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.5rem",
            fontWeight: 700,
            marginBottom: "1.25rem"
          }}
        >
          Orders Containing Your Items ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              padding: "2rem",
              borderRadius: "var(--radius-md)",
              textAlign: "center",
              color: "var(--text-muted)"
            }}
          >
            No customer orders placed for your garments yet.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {orders.map((o) => (
              <div
                key={o.id}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-md)",
                  padding: "1.25rem"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                    marginBottom: "0.75rem",
                    paddingBottom: "0.5rem",
                    borderBottom: "1px solid var(--border-color)"
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 700 }}>Order #{o.orderNumber || o.id}</span> &bull;{" "}
                    <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                      Buyer: {o.buyerName} ({o.buyerCity})
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                    {o.status === "Cancelled" ? (
                      <span className="badge badge-status-sold">Cancelled</span>
                    ) : (
                      <select
                        className="form-select"
                        aria-label={`Fulfillment status for order ${o.orderNumber || o.id}`}
                        value={o.status}
                        disabled={orderStatusMutation.isPending}
                        onChange={(e) => handleOrderStatusChange(o.id, e.target.value)}
                        style={{ width: "auto", padding: "0.28rem 0.65rem", fontSize: "0.8rem", fontWeight: 600 }}
                      >
                        {["Placed", "Processing", "Shipped", "Completed"].map((st) => (
                          <option key={st} value={st}>
                            Status: {st}
                          </option>
                        ))}
                      </select>
                    )}
                    <span style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                      Your share: Rs. {Number(o.sellerSubtotal || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {(o.items || []).map((it, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.85rem"
                      }}
                    >
                      <span>
                        &bull; {it.title} (x{it.quantity})
                      </span>
                      <span>Rs. {(Number(it.price) * Number(it.quantity)).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Deletion Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title="Delete Garment Listing"
        message={`Are you sure you want to permanently delete "${productToDelete?.title}" from the marketplace? This action cannot be undone.`}
        confirmLabel="Yes, Delete Listing"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setProductToDelete(null);
        }}
        isDanger={true}
      />
    </div>
  );
}
