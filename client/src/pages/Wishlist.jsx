import React from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import ProductCard from "../components/ProductCard";
import EmptyState from "../components/EmptyState";

export default function Wishlist() {
  const { wishlist, clearWishlist } = useCart();

  if (wishlist.length === 0) {
    return (
      <div className="container" style={{ paddingTop: "3rem" }}>
        <EmptyState
          title="No Saved Items Yet"
          message="Tap the heart icon on any pre-loved garment or book to save it here for later."
          actionText="Explore Marketplace"
          actionLink="/"
          icon={Heart}
        />
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: "2rem",
          flexWrap: "wrap",
          gap: "1rem"
        }}
      >
        <div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700 }}>
            Saved Wishlist ({wishlist.length})
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
            Your curated shortlist of pre-loved fashion pieces and books
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <Link to="/cart" className="btn btn-secondary btn-sm">
            <ShoppingBag size={15} /> View Bag
          </Link>
          <button
            type="button"
            onClick={clearWishlist}
            className="btn btn-secondary btn-sm"
            style={{ color: "var(--color-danger)" }}
          >
            Clear Saved
          </button>
        </div>
      </div>

      <div className="product-grid">
        {wishlist.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
