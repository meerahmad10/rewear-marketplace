import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ShoppingBag, Eye, Heart } from "lucide-react";
import { useCart } from "../context/CartContext";

const SVG_FALLBACK = "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22400%22%20height%3D%22480%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20480%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3Cstyle%20type%3D%22text%2Fcss%22%3E%23holder_1%20text%20%7B%20fill%3A%23999%3Bfont-weight%3Anormal%3Bfont-family%3Asans-serif%2Cmonospace%3Bfont-size%3A20pt%20%7D%20%3C%2Fstyle%3E%3C%2Fdefs%3E%3Cg%20id%3D%22holder_1%22%3E%3Crect%20width%3D%22400%22%20height%3D%22480%22%20fill%3D%22%23f3f0e8%22%3E%3C%2Frect%3E%3Cg%3E%3Ctext%20x%3D%22120%22%20y%3D%22245%22%3EReWear%20Item%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E";

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const [imgSrc, setImgSrc] = useState(product.imageUrl || SVG_FALLBACK);
  const [added, setAdded] = useState(false);

  const isSoldOut = product.status === "sold" || product.quantity <= 0;
  const saved = isWishlisted ? isWishlisted(product.id) : false;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSoldOut) return;

    const ok = addToCart(product, 1);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    }
  };

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-card-img-wrapper">
        <img
          src={imgSrc}
          alt={product.title}
          className="product-card-img"
          loading="lazy"
          onError={() => setImgSrc(SVG_FALLBACK)}
        />
        <div className="product-card-overlay">
          <span className="badge badge-condition">{product.condition}</span>
          {product.gender && product.category !== "Books" && (
            <span className="badge" style={{ background: "rgba(38, 78, 54, 0.9)", color: "#fff" }}>
              {product.gender}
            </span>
          )}
          <span className="badge badge-tag" style={{ background: "rgba(255,255,255,0.9)", color: "var(--text-main)" }}>
            {product.category === "Books" ? product.size : `Size: ${product.size}`}
          </span>
          {isSoldOut && (
            <span className="badge badge-status-sold" style={{ fontWeight: 700 }}>
              Sold Out
            </span>
          )}
        </div>
      </Link>

      <div className="product-card-body">
        <div className="product-card-meta">
          <span>{product.category}</span>
          <span>{product.quantity > 0 ? `${product.quantity} left` : "Out of stock"}</span>
        </div>

        <Link to={`/products/${product.id}`}>
          <h3 className="product-card-title" title={product.title}>
            {product.title}
          </h3>
        </Link>

        <div className="product-card-footer">
          <div>
            <div className="product-card-price">Rs. {product.price.toLocaleString()}</div>
            <div className="product-card-seller">By {product.sellerName}</div>
          </div>

          <div style={{ display: "flex", gap: "0.35rem" }}>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (toggleWishlist) toggleWishlist(product);
              }}
              className="btn btn-secondary btn-sm"
              title={saved ? "Remove from Wishlist" : "Save to Wishlist"}
              style={{
                padding: "0.45rem",
                borderRadius: "50%",
                color: saved ? "var(--color-danger)" : undefined
              }}
            >
              <Heart size={15} fill={saved ? "currentColor" : "none"} />
            </button>

            <Link
              to={`/products/${product.id}`}
              className="btn btn-secondary btn-sm"
              title="View details"
              style={{ padding: "0.45rem", borderRadius: "50%" }}
            >
              <Eye size={15} />
            </Link>

            <button
              onClick={handleAddToCart}
              disabled={isSoldOut}
              className={`btn btn-sm ${added ? "btn-primary" : "btn-primary"}`}
              style={{
                padding: "0.45rem 0.75rem",
                borderRadius: "var(--radius-sm)",
                backgroundColor: added ? "var(--color-success)" : undefined
              }}
              title={isSoldOut ? "Item is sold out" : "Add to Cart"}
            >
              {added ? <Check size={15} /> : <ShoppingBag size={15} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
