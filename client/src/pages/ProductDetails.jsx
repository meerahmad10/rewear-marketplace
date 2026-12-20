import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, ShoppingBag, Check, Truck, Sparkles, UserCheck, Heart, MessageSquare } from "lucide-react";
import { useProductDetails } from "../hooks/useProducts";
import { useStartChat } from "../hooks/useChats";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import LoadingState from "../components/LoadingState";
import ErrorMessage from "../components/ErrorMessage";
import StockBar from "../components/StockBar";
import CompleteOutfitSection from "../components/CompleteOutfitSection";

const SVG_FALLBACK =
  "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22600%22%20height%3D%22720%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20720%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_1%20text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3Asans-serif%2Cmonospace%3Bfont-size%3A24pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder_1%22%3E%3Crect%20width%3D%22600%22%20height%3D%22720%22%20fill%3D%22%23f3f0e8%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%22200%22%20y%3D%22360%22%3EReWear%20Garment%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, isWishlisted, showToast } = useCart();
  const startChatMutation = useStartChat();
  const saved = isWishlisted ? isWishlisted(id) : false;

  const { data: product, isLoading, isError, error, refetch } = useProductDetails(id);

  const [quantity, setQuantity] = useState(1);
  const [imgSrc, setImgSrc] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setImgSrc(product.imageUrl || SVG_FALLBACK);
      setQuantity(1);
    }
  }, [product]);

  if (isLoading) {
    return <LoadingState message="Loading garment details..." />;
  }

  if (isError || !product) {
    return (
      <div className="container" style={{ paddingTop: "4rem" }}>
        <ErrorMessage
          message={error?.message || "Product not found"}
          onRetry={() => refetch()}
        />
        <Link to="/" className="btn btn-secondary" style={{ marginTop: "1rem" }}>
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
      </div>
    );
  }

  const isSoldOut = product.status === "sold" || product.quantity <= 0;

  const isOwnListing = Boolean(user && product.sellerId === (user.id || user._id));

  const handleChatWithSeller = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    try {
      const conv = await startChatMutation.mutateAsync({
        sellerId: product.sellerId,
        productId: product.id
      });
      navigate(`/messages?c=${conv.id}`);
    } catch (err) {
      if (showToast) showToast(err.message || "Could not start chat.", "error");
    }
  };

  const handleAddToCart = () => {
    if (isSoldOut) return;
    const ok = addToCart(product, quantity);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      {/* Breadcrumb / Back button */}
      <div style={{ marginBottom: "1.5rem" }}>
        <button
          onClick={() => navigate(-1)}
          className="btn btn-secondary btn-sm"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
        >
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "3.5rem",
          alignItems: "flex-start"
        }}
      >
        {/* Left: Product Image */}
        <div>
          <div
            style={{
              width: "100%",
              aspectRatio: "3 / 3.8",
              borderRadius: "var(--radius-lg)",
              overflow: "hidden",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              boxShadow: "var(--shadow-sm)",
              position: "relative"
            }}
          >
            <img
              src={imgSrc || SVG_FALLBACK}
              alt={product.title}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              onError={() => setImgSrc(SVG_FALLBACK)}
            />

            <div
              style={{
                position: "absolute",
                top: "16px",
                left: "16px",
                display: "flex",
                gap: "0.5rem"
              }}
            >
              <span
                className="badge badge-condition"
                style={{ fontSize: "0.82rem", padding: "0.3rem 0.75rem", background: "#fff" }}
              >
                {product.condition}
              </span>
              {isSoldOut && (
                <span
                  className="badge badge-status-sold"
                  style={{ fontSize: "0.82rem", padding: "0.3rem 0.75rem" }}
                >
                  Sold Out
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Product Meta & Purchase Form */}
        <div>
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              marginBottom: "0.75rem",
              flexWrap: "wrap"
            }}
          >
            {product.productCode && (
              <span className="badge" style={{ background: "var(--bg-secondary)", fontWeight: 700 }}>
                {product.productCode}
              </span>
            )}
            <span className="badge badge-tag">{product.category}</span>
            {product.gender && product.category !== "Books" && (
              <span className="badge badge-role">{product.gender}</span>
            )}
            <span className="badge badge-condition">
              {product.category === "Books" ? `Format: ${product.size}` : `Size: ${product.size}`}
            </span>
            {product.aiMetadata?.dominantStyle && (
              <span
                className="badge"
                style={{
                  background: "var(--color-primary-light)",
                  color: "var(--color-primary)",
                  fontWeight: 600
                }}
              >
                {product.aiMetadata.dominantStyle}
              </span>
            )}
          </div>

          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "2rem",
              fontWeight: 700,
              lineHeight: 1.25,
              marginBottom: "1rem",
              color: "var(--text-main)"
            }}
          >
            {product.title}
          </h1>

          <div
            style={{
              fontSize: "2rem",
              fontWeight: 700,
              color: "var(--color-primary)",
              marginBottom: "1.1rem"
            }}
          >
            Rs. {Number(product.price).toLocaleString()}
          </div>

          <div style={{ marginBottom: "1.5rem", maxWidth: "280px" }}>
            <StockBar
              quantity={product.quantity}
              initialQuantity={product.initialQuantity}
            />
          </div>

          {/* Seller Card */}
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-md)",
              padding: "1rem 1.25rem",
              marginBottom: "1.75rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.75rem"
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  fontWeight: 700
                }}
              >
                Sold By Community Member
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-main)" }}>
                  {product.sellerName}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    color: "var(--color-primary)",
                    fontSize: "0.78rem",
                    fontWeight: 600
                  }}
                >
                  <UserCheck size={14} /> Verified
                </span>
              </div>
            </div>

            {!isOwnListing && (
              <button
                type="button"
                disabled={startChatMutation.isPending}
                onClick={handleChatWithSeller}
                className="btn btn-secondary btn-sm"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 600 }}
              >
                <MessageSquare size={15} color="var(--color-primary)" />
                {startChatMutation.isPending ? "Opening Chat..." : "Chat with Seller"}
              </button>
            )}
          </div>

          {/* Description */}
          <div style={{ marginBottom: "2rem" }}>
            <h3
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                marginBottom: "0.6rem"
              }}
            >
              Garment Details & Condition
            </h3>
            <p
              style={{
                color: "var(--text-muted)",
                lineHeight: 1.7,
                fontSize: "0.98rem",
                whiteSpace: "pre-line"
              }}
            >
              {product.description}
            </p>
          </div>

          {/* Quantity and Add to Cart Action */}
          <div
            style={{
              background: "var(--bg-secondary)",
              padding: "1.5rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-color)",
              marginBottom: "2rem"
            }}
          >
            {!isSoldOut ? (
              <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                  <label
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      color: "var(--text-muted)"
                    }}
                  >
                    Quantity
                  </label>
                  <select
                    className="form-select"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    style={{ width: "80px", padding: "0.6rem" }}
                  >
                    {Array.from(
                      { length: Math.min(product.quantity, 10) },
                      (_, i) => i + 1
                    ).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ flex: 1, display: "flex", gap: "0.6rem" }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: "0.78rem", opacity: 0 }}>Action</label>
                    <button
                      onClick={handleAddToCart}
                      className="btn btn-primary btn-block btn-lg"
                      style={{
                        backgroundColor: added ? "var(--color-success)" : undefined,
                        transition: "all 0.2s ease"
                      }}
                    >
                      {added ? (
                        <>
                          <Check size={20} /> Added to Bag!
                        </>
                      ) : (
                        <>
                          <ShoppingBag size={20} /> Add to Cart
                        </>
                      )}
                    </button>
                  </div>
                  <div>
                    <label style={{ fontSize: "0.78rem", opacity: 0 }}>Save</label>
                    <button
                      type="button"
                      onClick={() => toggleWishlist && toggleWishlist(product)}
                      className="btn btn-secondary btn-lg"
                      title={saved ? "Saved in Wishlist" : "Save to Wishlist"}
                      style={{
                        padding: "0.8rem 1rem",
                        color: saved ? "var(--color-danger)" : undefined
                      }}
                    >
                      <Heart size={20} fill={saved ? "currentColor" : "none"} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "0.5rem" }}>
                <div
                  style={{
                    fontWeight: 700,
                    color: "var(--color-danger)",
                    marginBottom: "0.25rem"
                  }}
                >
                  This piece has been sold
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Browse other listings in the {product.category} category.
                </div>
              </div>
            )}
          </div>

          {/* Sustainability & Assurance */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              fontSize: "0.85rem",
              color: "var(--text-muted)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Sparkles size={17} color="var(--color-primary)" />
              <span>
                <strong>Circular Impact:</strong> Choosing this item saves ~6.5 kg of CO2 and 1,800 L
                of textile water.
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Truck size={17} color="var(--color-primary)" />
              <span>
                <strong>Nationwide Dispatch:</strong> Express courier delivery across Pakistan.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Outfit Stylist Section ("Complete the Outfit") */}
      <CompleteOutfitSection anchorProduct={product} />
    </div>
  );
}
