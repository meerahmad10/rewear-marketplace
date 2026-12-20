import React from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import { CheckCircle2, PackageCheck, Home, Printer, XCircle } from "lucide-react";
import { useOrderDetails } from "../hooks/useOrders";
import LoadingState from "../components/LoadingState";
import ErrorMessage from "../components/ErrorMessage";

const FULFILLMENT_STEPS = ["Placed", "Processing", "Shipped", "Completed"];

export default function OrderConfirmation() {
  const { id } = useParams();
  const location = useLocation();

  const {
    data: order,
    isLoading,
    isError,
    error
  } = useOrderDetails(id, location.state?.order || null);

  if (isLoading) return <LoadingState message="Retrieving order receipt..." />;
  if (isError || !order) {
    return (
      <div className="container" style={{ paddingTop: "4rem", textAlign: "center" }}>
        <ErrorMessage message={error?.message || "Order not found."} />
        <Link to="/" className="btn btn-primary" style={{ marginTop: "1rem" }}>
          Return Home
        </Link>
      </div>
    );
  }

  const isCancelled = order.status === "Cancelled";
  const currentStepIndex = Math.max(0, FULFILLMENT_STEPS.indexOf(order.status));

  const paymentLabel =
    order.payment?.method === "Card"
      ? `Card •••• ${order.payment.cardLast4 || "4242"} (${order.payment.status})`
      : order.payment?.method === "JazzCash" || order.payment?.method === "EasyPaisa"
      ? `${order.payment.method} (${order.payment.status})`
      : "Cash on Delivery";

  return (
    <div className="container" style={{ paddingTop: "3rem", paddingBottom: "5rem" }}>
      <div
        style={{
          maxWidth: "720px",
          margin: "0 auto",
          background: "var(--bg-card)",
          padding: "2.75rem 2.5rem",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-md)",
          textAlign: "center"
        }}
      >
        {/* Header Icon */}
        <div
          style={{
            width: "68px",
            height: "68px",
            borderRadius: "50%",
            background: isCancelled ? "#fee2e2" : "var(--color-success-light)",
            color: isCancelled ? "var(--color-danger)" : "var(--color-success)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "1.1rem"
          }}
        >
          {isCancelled ? <XCircle size={38} /> : <CheckCircle2 size={40} />}
        </div>

        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "2rem",
            fontWeight: 700,
            marginBottom: "0.45rem"
          }}
        >
          {isCancelled ? "Order Cancelled" : "Thank You For Choosing ReWear!"}
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.96rem", marginBottom: "1.75rem" }}>
          {isCancelled
            ? "This order has been cancelled and reserved inventory was returned to the marketplace."
            : "Your order is confirmed. Inventory has been reserved and your seller has been notified for dispatch."}
        </p>

        {/* Live Fulfillment Progress Tracker */}
        {!isCancelled && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "0.5rem",
              marginBottom: "2rem",
              padding: "1rem",
              background: "var(--bg-secondary)",
              borderRadius: "var(--radius-md)"
            }}
          >
            {FULFILLMENT_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIndex;
              return (
                <div key={step} style={{ textAlign: "center" }}>
                  <div
                    style={{
                      width: "26px",
                      height: "26px",
                      margin: "0 auto 0.35rem",
                      borderRadius: "50%",
                      background: reached ? "var(--color-primary)" : "var(--border-color)",
                      color: reached ? "#fff" : "var(--text-muted)",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    {idx + 1}
                  </div>
                  <div
                    style={{
                      fontSize: "0.76rem",
                      fontWeight: reached ? 700 : 500,
                      color: reached ? "var(--color-primary)" : "var(--text-muted)"
                    }}
                  >
                    {step}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Order Meta Grid */}
        <div
          style={{
            background: "var(--bg-secondary)",
            borderRadius: "var(--radius-md)",
            padding: "1.25rem",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "1rem",
            marginBottom: "1.75rem",
            textAlign: "left"
          }}
        >
          <div>
            <div style={{ fontSize: "0.73rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Order Reference
            </div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
              #{order.orderNumber || order.id}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.73rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Order Date
            </div>
            <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
              {new Date(order.orderDate).toLocaleDateString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.73rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Payment
            </div>
            <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{paymentLabel}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.73rem", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Status
            </div>
            <span
              className={`badge ${
                isCancelled ? "badge-status-sold" : "badge-status-available"
              }`}
            >
              {order.status}
            </span>
          </div>
        </div>

        {/* Delivery Address */}
        <div
          style={{
            textAlign: "left",
            marginBottom: "1.75rem",
            padding: "1rem 1.25rem",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)"
          }}
        >
          <div
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              marginBottom: "0.35rem"
            }}
          >
            Delivery Recipient ({order.deliveryMethod === "express" ? "Express Courier" : "Standard Courier"})
          </div>
          <div style={{ fontWeight: 600 }}>{order.buyerDetails?.name}</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
            {order.buyerDetails?.address}, {order.buyerDetails?.city}
          </div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Phone: {order.buyerDetails?.phone}
          </div>
          {order.buyerDetails?.notes && (
            <div style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginTop: "0.25rem" }}>
              Note: <em>{order.buyerDetails.notes}</em>
            </div>
          )}
        </div>

        {/* Purchased Items List */}
        <div style={{ textAlign: "left", marginBottom: "2rem" }}>
          <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "0.85rem" }}>
            Order Items
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {(order.items || []).map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border-color)"
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{item.title}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {item.size} &bull; Qty: {item.quantity} &bull; Seller: {item.sellerName}
                  </div>
                </div>
                <div style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                  Rs. {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div style={{ paddingTop: "0.85rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            {order.shippingFee > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", color: "var(--text-muted)" }}>
                <span>Express Courier Fee</span>
                <span>Rs. {Number(order.shippingFee).toLocaleString()}</span>
              </div>
            )}
            {order.discountAmount > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", color: "var(--color-success)", fontWeight: 600 }}>
                <span>Promo Discount ({order.promoCode})</span>
                <span>- Rs. {Number(order.discountAmount).toLocaleString()}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "0.4rem" }}>
              <span style={{ fontWeight: 700, fontSize: "1.1rem" }}>Total Amount</span>
              <span style={{ fontWeight: 700, fontSize: "1.4rem", color: "var(--color-primary)" }}>
                Rs. {Number(order.totalAmount).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Next Actions */}
        <div style={{ display: "flex", gap: "0.85rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/buyer/dashboard" className="btn btn-primary">
            <PackageCheck size={18} /> View My Orders
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-secondary"
          >
            <Printer size={17} /> Print Receipt
          </button>
          <Link to="/" className="btn btn-secondary">
            <Home size={18} /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
