import React from "react";
import { Link } from "react-router-dom";
import {
  Package,
  User,
  Calendar,
  ShoppingBag,
  Leaf,
  Droplets,
  Wallet
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useBuyerOrders, useCancelOrder } from "../hooks/useOrders";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";

const SVG_FALLBACK =
  "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2280%22%20height%3D%2296%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2080%2096%22%3E%3Crect%20width%3D%2280%22%20height%3D%2296%22%20fill%3D%22%23f3f0e8%22%3E%3C%2Frect%3E%3C%2Fsvg%3E";

export default function BuyerDashboard() {
  const { user } = useAuth();
  const { showToast } = useCart();
  const userId = user?.id || user?._id || "guest";

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
    refetch
  } = useBuyerOrders(userId);

  const cancelOrderMutation = useCancelOrder();

  const handleCancelOrder = async (orderId, orderNumber) => {
    try {
      await cancelOrderMutation.mutateAsync(orderId);
      showToast(`Order #${orderNumber} cancelled and stock restored.`, "info");
    } catch (err) {
      showToast(err.message || "Could not cancel order.", "error");
    }
  };

  const activeOrders = orders.filter((o) => o.status !== "Cancelled");

  // Derived aggregations across active (non-cancelled) buyer orders
  const allPurchasedItems = activeOrders.flatMap((order) =>
    (order.items || []).map((item) => ({
      ...item,
      orderNumber: order.orderNumber || order.id,
      orderStatus: order.status,
      orderDate: order.orderDate
    }))
  );

  const totalGarmentsAdopted = allPurchasedItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

  const totalSpent = activeOrders.reduce(
    (sum, order) => sum + (Number(order.totalAmount) || 0),
    0
  );

  const estimatedCo2SavedKg = (totalGarmentsAdopted * 6.5).toFixed(1);
  const estimatedWaterSavedLiters = totalGarmentsAdopted * 1800;

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      {/* Header & Profile */}
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-lg)",
          padding: "2rem",
          marginBottom: "2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.5rem"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              background: "var(--color-primary-light)",
              color: "var(--color-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <User size={30} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <h1
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.65rem",
                  fontWeight: 700
                }}
              >
                Buyer Wardrobe Dashboard
              </h1>
              <span className="badge badge-role">{user?.role || "Buyer"}</span>
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "0.2rem" }}>
              <strong>{user?.name}</strong> &bull; {user?.email} &bull; Member since{" "}
              {new Date(user?.createdAt || Date.now()).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div>
          <Link to="/" className="btn btn-primary">
            <ShoppingBag size={17} /> Browse Marketplace
          </Link>
        </div>
      </div>

      {/* Aggregated Summary & Circular Eco-Impact Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "1.15rem",
          marginBottom: "2.5rem"
        }}
      >
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)",
            padding: "1.35rem"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "var(--text-muted)",
              fontSize: "0.82rem",
              marginBottom: "0.4rem"
            }}
          >
            <span>Total Spent</span>
            <Wallet size={17} color="var(--color-primary)" />
          </div>
          <div
            style={{ fontSize: "1.6rem", fontWeight: 700, color: "var(--color-primary)" }}
            data-testid="total-spent"
          >
            Rs. {totalSpent.toLocaleString()}
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            Across {orders.length} {orders.length === 1 ? "order" : "orders"}
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)",
            padding: "1.35rem"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "var(--text-muted)",
              fontSize: "0.82rem",
              marginBottom: "0.4rem"
            }}
          >
            <span>Garments Re-Circulated</span>
            <Package size={17} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 700 }} data-testid="total-garments">
            {totalGarmentsAdopted}
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            Pre-loved items adopted
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)",
            padding: "1.35rem"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "var(--text-muted)",
              fontSize: "0.82rem",
              marginBottom: "0.4rem"
            }}
          >
            <span>CO2 Footprint Avoided</span>
            <Leaf size={17} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>{estimatedCo2SavedKg} kg</div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            Est. vs fast-fashion production
          </div>
        </div>

        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)",
            padding: "1.35rem"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "var(--text-muted)",
              fontSize: "0.82rem",
              marginBottom: "0.4rem"
            }}
          >
            <span>Water Conserved</span>
            <Droplets size={17} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>
            {estimatedWaterSavedLiters.toLocaleString()} L
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
            Saved textile dyeing water
          </div>
        </div>
      </div>

      {/* Main State Section: Loading / Error / Empty / Success */}
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: "1.25rem"
          }}
        >
          <h2
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.45rem",
              fontWeight: 700
            }}
          >
            My Order History ({orders.length})
          </h2>
        </div>

        {isLoading ? (
          <LoadingState message="Fetching your order records..." />
        ) : isError ? (
          <ErrorMessage
            message={error?.message || "Could not retrieve order history."}
            onRetry={() => refetch()}
          />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders placed yet"
            message="When you purchase pre-owned fashion garments on ReWear, your order confirmations and shipping tracking will appear here."
            actionText="Explore Clothes"
            actionLink="/"
          />
        ) : (
          <>
            {/* Structured Purchased Garments Table */}
            <div
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius-md)",
                overflowX: "auto",
                marginBottom: "2rem"
              }}
            >
              <table
                aria-label="Purchased Garments Table"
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
                      fontSize: "0.8rem",
                      textTransform: "uppercase"
                    }}
                  >
                    <th style={{ padding: "0.85rem 1rem" }}>Order #</th>
                    <th style={{ padding: "0.85rem 1rem" }}>Garment Title</th>
                    <th style={{ padding: "0.85rem 1rem" }}>Category</th>
                    <th style={{ padding: "0.85rem 1rem" }}>Qty</th>
                    <th style={{ padding: "0.85rem 1rem" }}>Unit Price</th>
                    <th style={{ padding: "0.85rem 1rem", textAlign: "right" }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {allPurchasedItems.map((item, index) => (
                    <tr
                      key={`${item.orderNumber}-${item.productId || index}`}
                      style={{ borderBottom: "1px solid var(--border-color)" }}
                    >
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 600 }}>
                        {item.orderNumber}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <Link
                          to={`/products/${item.productId}`}
                          style={{ fontWeight: 600, color: "var(--text-main)" }}
                        >
                          {item.title}
                        </Link>
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        {item.category || "Apparel"} {item.size ? `(${item.size})` : ""}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>{item.quantity}</td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        Rs. {Number(item.price).toLocaleString()}
                      </td>
                      <td
                        style={{
                          padding: "0.85rem 1rem",
                          textAlign: "right",
                          fontWeight: 700,
                          color: "var(--color-primary)"
                        }}
                      >
                        Rs. {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Detailed Order Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "var(--radius-md)",
                    overflow: "hidden",
                    boxShadow: "var(--shadow-sm)"
                  }}
                >
                  <div
                    style={{
                      background: "var(--bg-secondary)",
                      padding: "1rem 1.5rem",
                      borderBottom: "1px solid var(--border-color)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "1rem"
                    }}
                  >
                    <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
                      <div>
                        <div
                          style={{
                            fontSize: "0.73rem",
                            textTransform: "uppercase",
                            color: "var(--text-muted)",
                            fontWeight: 700
                          }}
                        >
                          Order Reference
                        </div>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                          #{order.orderNumber || order.id}
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: "0.73rem",
                            textTransform: "uppercase",
                            color: "var(--text-muted)",
                            fontWeight: 700
                          }}
                        >
                          Date Placed
                        </div>
                        <div
                          style={{
                            fontSize: "0.9rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.3rem"
                          }}
                        >
                          <Calendar size={14} />
                          {new Date(order.orderDate).toLocaleDateString()}
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: "0.73rem",
                            textTransform: "uppercase",
                            color: "var(--text-muted)",
                            fontWeight: 700
                          }}
                        >
                          Total Amount
                        </div>
                        <div
                          style={{
                            fontWeight: 700,
                            color: "var(--color-primary)",
                            fontSize: "0.95rem"
                          }}
                        >
                          Rs. {Number(order.totalAmount).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                      <span
                        className={`badge ${
                          order.status === "Cancelled"
                            ? "badge-status-sold"
                            : "badge-status-available"
                        }`}
                      >
                        {order.status}
                      </span>
                      {order.status === "Placed" && (
                        <button
                          type="button"
                          disabled={cancelOrderMutation.isPending}
                          onClick={() =>
                            handleCancelOrder(order.id, order.orderNumber || order.id)
                          }
                          className="btn btn-danger-outline btn-sm"
                        >
                          Cancel Order
                        </button>
                      )}
                      <Link
                        to={`/order-confirmation/${order.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        View Receipt
                      </Link>
                    </div>
                  </div>

                  <div style={{ padding: "1.25rem 1.5rem" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                      {(order.items || []).map((item, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "1rem"
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                            <div
                              style={{
                                width: "54px",
                                height: "64px",
                                borderRadius: "var(--radius-sm)",
                                overflow: "hidden",
                                background: "var(--bg-secondary)",
                                flexShrink: 0
                              }}
                            >
                              <img
                                src={item.imageUrl || SVG_FALLBACK}
                                alt={item.title}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                onError={(e) => {
                                  e.target.src = SVG_FALLBACK;
                                }}
                              />
                            </div>
                            <div>
                              <Link
                                to={`/products/${item.productId}`}
                                style={{
                                  fontWeight: 600,
                                  fontSize: "0.95rem",
                                  color: "var(--text-main)"
                                }}
                              >
                                {item.title}
                              </Link>
                              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                                Qty: {item.quantity} &bull; Rs.{" "}
                                {Number(item.price).toLocaleString()} each
                              </div>
                            </div>
                          </div>

                          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                            Rs. {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
