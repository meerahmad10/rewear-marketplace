import React from "react";
import { Link } from "react-router-dom";
import { Sparkles, ShieldCheck, RefreshCw } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Col 1: Brand story */}
          <div className="footer-col">
            <div className="nav-brand" style={{ marginBottom: "0.85rem" }}>
              <Sparkles size={22} color="#264E36" />
              <span>ReWear</span>
            </div>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.9rem",
                lineHeight: 1.6,
                maxWidth: "340px",
                marginBottom: "1rem"
              }}
            >
              Empowering circular fashion and sustainable living across Pakistan. Give pre-owned
              garments and books a second life while reducing global waste.
            </p>
            <div
              style={{
                display: "flex",
                gap: "1rem",
                color: "var(--color-primary)",
                fontSize: "0.82rem",
                fontWeight: 600
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <ShieldCheck size={16} /> Verified Sellers
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <RefreshCw size={16} /> 100% Circular
              </span>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div className="footer-col">
            <h4>Collections</h4>
            <ul className="footer-links">
              <li><Link to="/?category=Jackets">Jackets & Outerwear</Link></li>
              <li><Link to="/?category=Jeans">Denim & Jeans</Link></li>
              <li><Link to="/?category=Dresses">Dresses & Ethnic</Link></li>
              <li><Link to="/?category=Shoes">Footwear & Sneakers</Link></li>
              <li><Link to="/?category=Books">Pre-Loved Books</Link></li>
            </ul>
          </div>

          {/* Col 3: Community */}
          <div className="footer-col">
            <h4>Account & Bag</h4>
            <ul className="footer-links">
              <li><Link to="/">Browse Marketplace</Link></li>
              <li><Link to="/wishlist">Saved Wishlist</Link></li>
              <li><Link to="/cart">Shopping Bag</Link></li>
              <li><Link to="/seller/products/new">List an Item</Link></li>
            </ul>
          </div>

          {/* Col 4: Delivery & Buyer Protection */}
          <div className="footer-col">
            <h4>Nationwide Delivery</h4>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.85rem",
                lineHeight: 1.5,
                marginBottom: "0.75rem"
              }}
            >
              Tracked courier delivery across Islamabad, Lahore, Karachi, and major cities with Cash
              on Delivery, JazzCash, EasyPaisa, and Card checkout.
            </p>
            <div
              style={{
                background: "var(--bg-secondary)",
                padding: "0.6rem 0.8rem",
                borderRadius: "6px",
                fontSize: "0.78rem",
                color: "var(--text-muted)"
              }}
            >
              Use code <strong>REWEAR10</strong> at checkout for 10% off sustainable wardrobe orders.
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div>&copy; {new Date().getFullYear()} ReWear Circular Marketplace. All rights reserved.</div>
          <div style={{ display: "flex", gap: "1.5rem" }}>
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Buyer Protection</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
