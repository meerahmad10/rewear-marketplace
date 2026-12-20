import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, ShieldCheck } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import EmptyState from "../components/EmptyState";

const SVG_FALLBACK = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22200%22%20height%3D%22240%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20200%20240%22%20preserveAspectRatio%3D%22none%22%3E%3Crect%20width%3D%22200%22%20height%3D%22240%22%20fill%3D%22%23f3f0e8%22%3E%3C%2Frect%3E%3C%2Fsvg%3E";

export default function Cart() {
  const { items, updateQuantity, removeFromCart, clearCart, totalPrice, totalItems } = useCart();
  const { isAuthenticated, isBuyer } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container" style={{ paddingTop: "3rem" }}>
        <EmptyState
          title="Your Shopping Bag is Empty"
          message="You haven't added any pre-loved fashion gems yet. Discover curated vintage drops and pre-owned essentials."
          actionText="Explore Marketplace"
          actionLink="/"
          icon={ShoppingBag}
        />
      </div>
    );
  }

  const handleCheckoutClick = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: "/checkout" } } });
    } else {
      navigate("/checkout");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "2rem" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700 }}>
            Shopping Bag
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            {totalItems} {totalItems === 1 ? "item" : "items"} ready for sustainable checkout
          </p>
        </div>
        <button
          onClick={clearCart}
          className="btn btn-secondary btn-sm"
          style={{ fontSize: "0.8rem", color: "var(--color-danger)" }}
        >
          Clear Bag
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr", gap: "2.5rem", alignItems: "flex-start" }}>
        {/* Items List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {items.map(({ product, quantity }) => {
            const itemTotal = product.price * quantity;
            const isAtMaxStock = quantity >= product.quantity;

            return (
              <div
                key={product.id}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-md)",
                  padding: "1.25rem",
                  display: "flex",
                  gap: "1.25rem",
                  alignItems: "center"
                }}
              >
                {/* Thumbnail */}
                <div style={{ width: "90px", height: "110px", borderRadius: "var(--radius-sm)", overflow: "hidden", background: "var(--bg-secondary)", flexShrink: 0 }}>
                  <img
                    src={product.imageUrl || SVG_FALLBACK}
                    alt={product.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => { e.target.src = SVG_FALLBACK; }}
                  />
                </div>

                {/* Details */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.25rem" }}>
                    <span className="badge badge-tag" style={{ fontSize: "0.7rem", padding: "1px 6px" }}>{product.category}</span>
                    <span className="badge badge-condition" style={{ fontSize: "0.7rem", padding: "1px 6px" }}>Size: {product.size}</span>
                  </div>

                  <Link to={`/products/${product.id}`} style={{ fontWeight: 600, fontSize: "1rem", color: "var(--text-main)", display: "inline-block", marginBottom: "0.25rem" }}>
                    {product.title}
                  </Link>

                  <div style={{ fontSize: "0.8rem", color: "var(--text-light)" }}>
                    Seller: {product.sellerName} | Unit: Rs. {product.price.toLocaleString()}
                  </div>
                </div>

                {/* Quantity Controls */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.3rem" }}>
                  <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", background: "var(--bg-card)" }}>
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      style={{ background: "none", border: "none", padding: "0.4rem 0.6rem", cursor: "pointer", color: "var(--text-main)" }}
                      title="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ minWidth: "28px", textAlign: "center", fontSize: "0.9rem", fontWeight: 600 }}>
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isAtMaxStock}
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      style={{ background: "none", border: "none", padding: "0.4rem 0.6rem", cursor: isAtMaxStock ? "not-allowed" : "pointer", opacity: isAtMaxStock ? 0.4 : 1, color: "var(--text-main)" }}
                      title={isAtMaxStock ? "Maximum available stock reached" : "Increase quantity"}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  {isAtMaxStock && (
                    <span style={{ fontSize: "0.68rem", color: "var(--color-warning)", fontWeight: 600 }}>
                      Max stock ({product.quantity})
                    </span>
                  )}
                </div>

                {/* Subtotal & Delete */}
                <div style={{ textAlign: "right", minWidth: "90px" }}>
                  <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--color-primary)" }}>
                    Rs. {itemTotal.toLocaleString()}
                  </div>
                  <button
                    onClick={() => removeFromCart(product.id)}
                    style={{ background: "none", border: "none", color: "var(--color-danger)", cursor: "pointer", marginTop: "0.4rem", padding: "4px" }}
                    title="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary Box */}
        <div style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-lg)",
          padding: "1.75rem",
          boxShadow: "var(--shadow-sm)"
        }}>
          <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1.25rem", paddingBottom: "0.75rem", borderBottom: "1px solid var(--border-color)" }}>
            Order Summary
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.92rem", marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
              <span>Items Subtotal</span>
              <span>Rs. {totalPrice.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
              <span>Standard Nationwide Courier</span>
              <span style={{ color: "var(--color-success)", fontWeight: 600 }}>FREE</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
              <span>Promo Codes</span>
              <span>Apply at checkout</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: "1rem", borderTop: "1px solid var(--border-color)", marginBottom: "1.5rem" }}>
            <span style={{ fontSize: "1.1rem", fontWeight: 700 }}>Estimated Total</span>
            <span style={{ fontSize: "1.6rem", fontWeight: 700, color: "var(--color-primary)" }}>
              Rs. {totalPrice.toLocaleString()}
            </span>
          </div>

          {isAuthenticated && !isBuyer ? (
            <div style={{ padding: "0.9rem", background: "var(--bg-secondary)", borderRadius: "var(--radius-md)", fontSize: "0.84rem", color: "var(--text-muted)", textAlign: "center", marginBottom: "0.75rem" }}>
              You are signed in as a Seller/Admin. Sign in with a <strong>Buyer</strong> account to complete checkout.
            </div>
          ) : (
            <button
              onClick={handleCheckoutClick}
              className="btn btn-primary btn-block btn-lg"
            >
              Proceed to Checkout <ArrowRight size={18} />
            </button>
          )}

          <div style={{ marginTop: "1rem", textAlign: "center" }}>
            <Link to="/" style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              &larr; Continue Browsing Marketplace
            </Link>
          </div>

          <div style={{ marginTop: "1.5rem", padding: "0.85rem", background: "var(--bg-secondary)", borderRadius: "var(--radius-md)", fontSize: "0.78rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ShieldCheck size={18} color="var(--color-primary)" style={{ flexShrink: 0 }} />
            <span>Buyer protection active. Supports Cash on Delivery, JazzCash, EasyPaisa, and Card checkout.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
