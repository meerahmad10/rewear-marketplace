import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ShoppingBag, Check, Layers, ChevronUp, BookOpen } from "lucide-react";
import { useCompleteOutfit } from "../hooks/useProducts";
import { useCart } from "../context/CartContext";

const SVG_FALLBACK =
  "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22360%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22300%22%20height%3D%22360%22%20fill%3D%22%23f3f0e8%22/%3E%3C/svg%3E";

export default function CompleteOutfitSection({ anchorProduct }) {
  const { addToCart } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [bundleAdded, setBundleAdded] = useState(false);

  // Reset collapsed state whenever user navigates to a different product
  useEffect(() => {
    setIsOpen(false);
    setBundleAdded(false);
  }, [anchorProduct?.id]);

  const isBook = anchorProduct?.category === "Books";

  // Lazy fetch: ONLY queries the backend when the user explicitly clicks the button
  const { data, isLoading, isError, refetch } = useCompleteOutfit(anchorProduct?.id, {
    enabled: isOpen
  });

  if (!isOpen) {
    return (
      <div
        style={{
          marginTop: "2.75rem",
          padding: "1.5rem 2rem",
          background: "var(--bg-secondary)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-lg)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem"
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "0.2rem" }}>
            {isBook ? "Looking for your next great read?" : "Want to style a full look around this piece?"}
          </div>
          <div style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
            {isBook
              ? "Discover matching titles currently available in our community book collection."
              : "See matching tops, bottoms, outerwear, and footwear available in store right now."}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="btn btn-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
        >
          {isBook ? <BookOpen size={17} /> : <Sparkles size={17} />}
          {isBook ? "Show Companion Reads" : "Complete the Outfit"}
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        style={{
          marginTop: "2.75rem",
          padding: "2.25rem",
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-lg)",
          textAlign: "center",
          color: "var(--text-muted)"
        }}
      >
        <Sparkles size={22} style={{ marginBottom: "0.5rem", color: "var(--color-primary)" }} />
        <div style={{ fontWeight: 600 }}>
          {isBook ? "Finding companion books..." : "Finding matching pieces from store inventory..."}
        </div>
      </div>
    );
  }

  if (isError || !data || !data.recommendations || data.recommendations.length === 0) {
    return (
      <div
        style={{
          marginTop: "2.75rem",
          padding: "1.75rem",
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-lg)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem"
        }}
      >
        <span style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          No matching items are currently in stock to pair with this listing.
        </span>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {isError && (
            <button type="button" onClick={() => refetch()} className="btn btn-secondary btn-sm">
              Try Again
            </button>
          )}
          <button type="button" onClick={() => setIsOpen(false)} className="btn btn-secondary btn-sm">
            Hide
          </button>
        </div>
      </div>
    );
  }

  const {
    recommendations,
    bundleSummary,
    anchorProduct: anchorMeta,
    isApparel = true,
    sectionTitle = "Complete the Outfit"
  } = data;

  const anchorAvailable = anchorProduct?.status === "available" && anchorProduct?.quantity > 0;

  const handleAddFullOutfit = () => {
    let addedCount = 0;
    if (anchorAvailable) {
      if (addToCart(anchorProduct, 1)) addedCount += 1;
    }
    recommendations.forEach((rec) => {
      if (addToCart(rec.product, 1)) addedCount += 1;
    });
    if (addedCount > 0) {
      setBundleAdded(true);
      setTimeout(() => setBundleAdded(false), 2400);
    }
  };

  return (
    <section
      aria-label="Complete the Outfit Recommendations"
      style={{
        marginTop: "2.75rem",
        padding: "2.25rem",
        background: "var(--bg-card)",
        border: "1px solid var(--border-color)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-sm)"
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "1.25rem",
          marginBottom: "1.75rem",
          paddingBottom: "1.25rem",
          borderBottom: "1px solid var(--border-color)"
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              background: "var(--color-primary-light)",
              color: "var(--color-primary)",
              padding: "0.3rem 0.75rem",
              borderRadius: "999px",
              fontSize: "0.76rem",
              fontWeight: 700,
              marginBottom: "0.6rem"
            }}
          >
            <Sparkles size={13} />
            {isApparel ? "PERSONAL WARDROBE STYLIST" : "COMMUNITY BOOK PICKS"}
          </div>

          <h2
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.65rem",
              fontWeight: 700,
              marginBottom: "0.35rem"
            }}
          >
            {sectionTitle}
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            {isApparel ? (
              <>
                Curated for <strong>{anchorMeta?.gender || "Unisex"}</strong> styling to pair with
                your <strong>{anchorMeta?.detectedStyle}</strong> piece in{" "}
                <strong>{anchorMeta?.detectedColorPalette}</strong>.
              </>
            ) : (
              <>Hand-picked companion reads available in our store right now.</>
            )}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <div
            style={{
              background: "var(--bg-secondary)",
              padding: "0.9rem 1.15rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-color)",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "0.45rem"
            }}
          >
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Full {bundleSummary.totalOutfitPieces}-Item Bundle:{" "}
              <strong style={{ color: "var(--color-primary)", fontSize: "1.05rem" }}>
                Rs. {bundleSummary.completeOutfitTotal.toLocaleString()}
              </strong>
            </div>
            <button
              type="button"
              onClick={handleAddFullOutfit}
              className="btn btn-primary btn-sm"
              style={{
                backgroundColor: bundleAdded ? "var(--color-success)" : undefined
              }}
            >
              {bundleAdded ? (
                <>
                  <Check size={15} /> Bundle Added to Bag!
                </>
              ) : (
                <>
                  <Layers size={15} /> {isApparel ? "Add Full Outfit to Bag" : "Add All Books to Bag"}
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="btn btn-secondary btn-sm"
            title="Hide suggestions"
            style={{ alignSelf: "flex-start" }}
          >
            <ChevronUp size={15} /> Hide
          </button>
        </div>
      </div>

      {/* Recommendations Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1.25rem"
        }}
      >
        {recommendations.map((rec) => (
          <div
            key={rec.product.id}
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-md)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between"
            }}
          >
            <div>
              <div style={{ position: "relative", aspectRatio: "4 / 4.4", background: "#eee" }}>
                <Link to={`/products/${rec.product.id}`}>
                  <img
                    src={rec.product.imageUrl || SVG_FALLBACK}
                    alt={rec.product.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => {
                      e.target.src = SVG_FALLBACK;
                    }}
                  />
                </Link>
                <span
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    background: "rgba(24, 27, 26, 0.85)",
                    color: "#fff",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "999px",
                    fontSize: "0.72rem",
                    fontWeight: 700
                  }}
                >
                  {rec.slot}
                </span>
                <span
                  style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    background: "var(--color-primary)",
                    color: "#fff",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "999px",
                    fontSize: "0.72rem",
                    fontWeight: 700
                  }}
                >
                  {rec.matchScore}% Match
                </span>
              </div>

              <div style={{ padding: "1rem" }}>
                <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
                  {rec.product.category}
                  {rec.product.gender && rec.product.category !== "Books"
                    ? ` • ${rec.product.gender}`
                    : ""}
                  {` • ${rec.product.size}`}
                </div>
                <Link
                  to={`/products/${rec.product.id}`}
                  style={{
                    fontWeight: 700,
                    fontSize: "0.95rem",
                    color: "var(--text-main)",
                    display: "block",
                    marginBottom: "0.4rem"
                  }}
                >
                  {rec.product.title}
                </Link>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", lineHeight: 1.45 }}>
                  {rec.matchReason}
                </p>
              </div>
            </div>

            <div
              style={{
                padding: "0.85rem 1rem",
                borderTop: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--bg-card)"
              }}
            >
              <span style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                Rs. {rec.product.price.toLocaleString()}
              </span>
              <button
                type="button"
                onClick={() => addToCart(rec.product, 1)}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: "0.76rem", padding: "0.3rem 0.65rem" }}
              >
                <ShoppingBag size={13} /> Add Piece
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
