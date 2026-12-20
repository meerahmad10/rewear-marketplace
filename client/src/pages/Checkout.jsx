import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ShieldCheck,
  ArrowLeft,
  CreditCard,
  Truck,
  Smartphone,
  Banknote,
  Tag,
  CheckCircle2,
  X
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useCreateOrder } from "../hooks/useOrders";
import { orderService } from "../services/orderService";
import ErrorMessage from "../components/ErrorMessage";

const PAKISTAN_CITIES = [
  "Islamabad",
  "Lahore",
  "Karachi",
  "Rawalpindi",
  "Peshawar",
  "Faisalabad",
  "Multan",
  "Quetta",
  "Sialkot",
  "Hyderabad"
];

export default function Checkout() {
  const { items, totalPrice, clearCart, showToast } = useCart();
  const { user, isBuyer } = useAuth();
  const navigate = useNavigate();
  const createOrderMutation = useCreateOrder();

  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: "+92 300 1234567",
    address: "House 42, Street 8, F-7/2",
    city: "Islamabad",
    notes: ""
  });

  const [deliveryMethod, setDeliveryMethod] = useState("standard"); // "standard" | "express"
  const [paymentMethod, setPaymentMethod] = useState("COD"); // "COD" | "JazzCash" | "EasyPaisa" | "Card"

  const [walletPhone, setWalletPhone] = useState("03001234567");
  const [cardDetails, setCardDetails] = useState({
    holderName: user?.name || "",
    number: "",
    expiry: "",
    cvv: ""
  });

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState(null);

  const [error, setError] = useState(null);
  const submitting = createOrderMutation.isPending;

  if (items.length === 0) {
    return (
      <div className="container" style={{ paddingTop: "4rem", textAlign: "center" }}>
        <p style={{ marginBottom: "1rem" }}>Your shopping bag is empty. Nothing to check out.</p>
        <Link to="/" className="btn btn-primary">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const shippingFee = deliveryMethod === "express" ? 250 : 0;
  const discountAmount = appliedPromo?.discountAmount || 0;
  const payableTotal = Math.max(0, totalPrice + shippingFee - discountAmount);

  const handleChange = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleApplyPromo = async (codeToApply) => {
    const cleanCode = (codeToApply ?? promoInput).trim().toUpperCase();
    if (!cleanCode) return;

    setPromoLoading(true);
    setPromoError(null);
    try {
      const res = await orderService.validatePromo({
        code: cleanCode,
        subtotal: totalPrice
      });
      if (res?.success && res.data) {
        setAppliedPromo(res.data);
        setPromoInput(res.data.code);
        showToast(`Applied ${res.data.code}: Saved Rs. ${res.data.discountAmount.toLocaleString()}!`, "success");
      }
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.message || "Invalid promo code.");
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError(null);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.phone.trim() || !formData.address.trim() || !formData.city.trim()) {
      setError("Please complete all recipient and delivery address fields.");
      return;
    }

    if (formData.phone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-12 digit phone number.");
      return;
    }

    if (!isBuyer) {
      setError("Only Buyer accounts can place marketplace orders.");
      return;
    }

    const paymentDetails = {};
    if (paymentMethod === "JazzCash" || paymentMethod === "EasyPaisa") {
      if (walletPhone.replace(/\D/g, "").length < 10) {
        setError(`Please provide a valid 11-digit ${paymentMethod} mobile account number.`);
        return;
      }
      paymentDetails.walletPhone = walletPhone.trim();
    } else if (paymentMethod === "Card") {
      const rawDigits = cardDetails.number.replace(/\D/g, "");
      if (rawDigits.length < 13 || rawDigits.length > 19) {
        setError("Please enter a valid 16-digit debit or credit card number.");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardDetails.expiry.trim())) {
        setError("Card expiry must be in MM/YY format (e.g., 08/29).");
        return;
      }
      if (!/^\d{3,4}$/.test(cardDetails.cvv.trim())) {
        setError("Please enter a valid 3 or 4 digit security CVV.");
        return;
      }
      paymentDetails.cardLast4 = rawDigits.slice(-4);
    }

    setError(null);

    try {
      const payload = {
        buyerDetails: formData,
        deliveryMethod,
        paymentMethod,
        paymentDetails,
        promoCode: appliedPromo?.code || "",
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity
        }))
      };

      const createdOrder = await createOrderMutation.mutateAsync(payload);
      clearCart();
      navigate(`/order-confirmation/${createdOrder.id}`, { state: { order: createdOrder } });
    } catch (err) {
      setError(err.message || "Checkout failed. Some items may have changed inventory status.");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <Link
          to="/cart"
          className="btn btn-secondary btn-sm"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
        >
          <ArrowLeft size={16} /> Back to Shopping Bag
        </Link>
      </div>

      <div style={{ maxWidth: "980px", margin: "0 auto" }}>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "2rem",
            fontWeight: 700,
            marginBottom: "1.5rem"
          }}
        >
          Secure Checkout
        </h1>

        {error && <ErrorMessage message={error} />}

        <form
          onSubmit={handlePlaceOrder}
          style={{
            display: "grid",
            gridTemplateColumns: "1.35fr 1fr",
            gap: "2rem",
            alignItems: "flex-start"
          }}
        >
          {/* Left Column: Address, Delivery Speed & Payment */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* 1. Delivery Address */}
            <div
              style={{
                background: "var(--bg-card)",
                padding: "1.75rem",
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-color)",
                boxShadow: "var(--shadow-sm)"
              }}
            >
              <h2
                style={{
                  fontSize: "1.15rem",
                  fontWeight: 700,
                  marginBottom: "1.25rem",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border-color)"
                }}
              >
                1. Recipient & Delivery Address
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="form-group">
                  <label className="form-label">Full Recipient Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Hamza Khan"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="+92 300 1234567"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label">Street Address / Sector *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="House, Street, Block / Sector"
                    value={formData.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">City *</label>
                  <select
                    className="form-select"
                    value={formData.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                  >
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Courier Note (Optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Call on arrival"
                    value={formData.notes}
                    onChange={(e) => handleChange("notes", e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* 2. Delivery Speed */}
            <div
              style={{
                background: "var(--bg-card)",
                padding: "1.75rem",
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-color)",
                boxShadow: "var(--shadow-sm)"
              }}
            >
              <h2
                style={{
                  fontSize: "1.15rem",
                  fontWeight: 700,
                  marginBottom: "1rem",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border-color)"
                }}
              >
                2. Courier Dispatch Speed
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("standard")}
                  style={{
                    textAlign: "left",
                    padding: "1rem",
                    borderRadius: "var(--radius-md)",
                    border: `2px solid ${
                      deliveryMethod === "standard" ? "var(--color-primary)" : "var(--border-color)"
                    }`,
                    background:
                      deliveryMethod === "standard" ? "var(--color-primary-light)" : "var(--bg-card)",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                    <span>Standard Ground</span>
                    <span style={{ color: "var(--color-success)" }}>FREE</span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                    3–5 business days nationwide
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMethod("express")}
                  style={{
                    textAlign: "left",
                    padding: "1rem",
                    borderRadius: "var(--radius-md)",
                    border: `2px solid ${
                      deliveryMethod === "express" ? "var(--color-primary)" : "var(--border-color)"
                    }`,
                    background:
                      deliveryMethod === "express" ? "var(--color-primary-light)" : "var(--bg-card)",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                    <span>Express Priority</span>
                    <span style={{ color: "var(--color-primary)" }}>Rs. 250</span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                    1–2 business days priority courier
                  </div>
                </button>
              </div>
            </div>

            {/* 3. Payment Method */}
            <div
              style={{
                background: "var(--bg-card)",
                padding: "1.75rem",
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-color)",
                boxShadow: "var(--shadow-sm)"
              }}
            >
              <h2
                style={{
                  fontSize: "1.15rem",
                  fontWeight: 700,
                  marginBottom: "1rem",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border-color)"
                }}
              >
                3. Payment Method
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "0.75rem",
                  marginBottom: "1rem"
                }}
              >
                {[
                  { id: "COD", label: "Cash on Delivery", sub: "Pay upon doorstep receipt", icon: Banknote },
                  { id: "JazzCash", label: "JazzCash Wallet", sub: "Instant mobile transfer", icon: Smartphone },
                  { id: "EasyPaisa", label: "EasyPaisa Wallet", sub: "Instant mobile transfer", icon: Smartphone },
                  { id: "Card", label: "Debit / Credit Card", sub: "Visa or Mastercard", icon: CreditCard }
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      style={{
                        textAlign: "left",
                        padding: "0.9rem 1rem",
                        borderRadius: "var(--radius-md)",
                        border: `2px solid ${active ? "var(--color-primary)" : "var(--border-color)"}`,
                        background: active ? "var(--color-primary-light)" : "var(--bg-card)",
                        cursor: "pointer"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.9rem" }}>
                        <Icon size={16} color="var(--color-primary)" />
                        <span>{opt.label}</span>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === "JazzCash" || paymentMethod === "EasyPaisa") && (
                <div
                  style={{
                    background: "var(--bg-secondary)",
                    padding: "1rem",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)"
                  }}
                >
                  <label className="form-label" style={{ fontSize: "0.82rem" }}>
                    {paymentMethod} Registered Mobile Number *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="03XX XXXXXXX"
                    value={walletPhone}
                    onChange={(e) => setWalletPhone(e.target.value)}
                  />
                </div>
              )}

              {paymentMethod === "Card" && (
                <div
                  style={{
                    background: "var(--bg-secondary)",
                    padding: "1rem",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.85rem"
                  }}
                >
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label className="form-label" style={{ fontSize: "0.82rem" }}>
                      Cardholder Name *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Name on card"
                      value={cardDetails.holderName}
                      onChange={(e) =>
                        setCardDetails((p) => ({ ...p, holderName: e.target.value }))
                      }
                    />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label className="form-label" style={{ fontSize: "0.82rem" }}>
                      Card Number *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="4242 4242 4242 4242"
                      maxLength={19}
                      value={cardDetails.number}
                      onChange={(e) =>
                        setCardDetails((p) => ({ ...p, number: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: "0.82rem" }}>
                      Expiry (MM/YY) *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="08/29"
                      maxLength={5}
                      value={cardDetails.expiry}
                      onChange={(e) =>
                        setCardDetails((p) => ({ ...p, expiry: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: "0.82rem" }}>
                      CVV *
                    </label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="123"
                      maxLength={4}
                      value={cardDetails.cvv}
                      onChange={(e) =>
                        setCardDetails((p) => ({ ...p, cvv: e.target.value }))
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Review, Promo Code & Final Submit */}
          <div
            style={{
              background: "var(--bg-card)",
              padding: "1.75rem",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border-color)",
              boxShadow: "var(--shadow-sm)"
            }}
          >
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem" }}>
              Order Summary ({items.length} {items.length === 1 ? "item" : "items"})
            </h3>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                maxHeight: "260px",
                overflowY: "auto",
                marginBottom: "1.25rem",
                paddingRight: "4px"
              }}
            >
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "0.88rem"
                  }}
                >
                  <div style={{ maxWidth: "200px" }}>
                    <div
                      style={{
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis"
                      }}
                    >
                      {product.title}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                      Qty: {quantity} &bull; Rs. {product.price.toLocaleString()} ea
                    </div>
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    Rs. {(product.price * quantity).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            {/* Promo Code Box */}
            <div
              style={{
                background: "var(--bg-secondary)",
                padding: "0.95rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-color)",
                marginBottom: "1.25rem"
              }}
            >
              <div style={{ fontSize: "0.8rem", fontWeight: 700, marginBottom: "0.45rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <Tag size={14} color="var(--color-primary)" /> Promo / Eco-Discount Code
              </div>

              {appliedPromo ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "var(--color-primary-light)",
                    color: "var(--color-primary)",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "0.82rem",
                    fontWeight: 600
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                    <CheckCircle2 size={14} /> {appliedPromo.code} (-Rs.{" "}
                    {appliedPromo.discountAmount.toLocaleString()})
                  </span>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
                    title="Remove promo"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter REWEAR10 or GREEN200"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      style={{ fontSize: "0.82rem", padding: "0.45rem 0.65rem" }}
                    />
                    <button
                      type="button"
                      disabled={promoLoading || !promoInput.trim()}
                      onClick={() => handleApplyPromo()}
                      className="btn btn-secondary btn-sm"
                    >
                      {promoLoading ? "..." : "Apply"}
                    </button>
                  </div>
                  {promoError && (
                    <div style={{ color: "var(--color-danger)", fontSize: "0.75rem", marginTop: "0.35rem" }}>
                      {promoError}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                    {["REWEAR10", "GREEN200"].map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleApplyPromo(code)}
                        style={{
                          fontSize: "0.7rem",
                          padding: "0.15rem 0.5rem",
                          borderRadius: "999px",
                          border: "1px dashed var(--color-primary)",
                          background: "#fff",
                          color: "var(--color-primary)",
                          cursor: "pointer",
                          fontWeight: 600
                        }}
                      >
                        Try {code}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Totals Breakdown */}
            <div style={{ paddingTop: "0.75rem", borderTop: "1px solid var(--border-color)" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.9rem",
                  color: "var(--text-muted)",
                  marginBottom: "0.35rem"
                }}
              >
                <span>Subtotal:</span>
                <span>Rs. {totalPrice.toLocaleString()}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.9rem",
                  color: "var(--text-muted)",
                  marginBottom: "0.35rem"
                }}
              >
                <span>Courier Shipping:</span>
                <span style={{ color: shippingFee === 0 ? "var(--color-success)" : undefined, fontWeight: 600 }}>
                  {shippingFee === 0 ? "FREE" : `Rs. ${shippingFee.toLocaleString()}`}
                </span>
              </div>
              {discountAmount > 0 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.9rem",
                    color: "var(--color-success)",
                    fontWeight: 600,
                    marginBottom: "0.35rem"
                  }}
                >
                  <span>Discount ({appliedPromo?.code}):</span>
                  <span>- Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  marginTop: "0.65rem",
                  paddingTop: "0.65rem",
                  borderTop: "1px solid var(--border-color)"
                }}
              >
                <span>Total Payable:</span>
                <span style={{ color: "var(--color-primary)" }}>
                  Rs. {payableTotal.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-block btn-lg"
              style={{ marginTop: "1.5rem" }}
            >
              {submitting
                ? "Confirming Order..."
                : `Place Order (Rs. ${payableTotal.toLocaleString()})`}
            </button>

            <div
              style={{
                marginTop: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.76rem",
                color: "var(--text-muted)"
              }}
            >
              <ShieldCheck size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
              <span>
                Encrypted checkout with live stock reservation and free cancellation before dispatch.
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
