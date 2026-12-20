import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Sparkles,
  PlusCircle,
  LayoutDashboard,
  Package,
  LogOut,
  LogIn,
  User,
  Heart,
  ShieldCheck,
  MessageSquare,
  Wand2
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useConversations } from "../hooks/useChats";

export default function Navbar() {
  const { user, isAuthenticated, isSeller, isBuyer, isAdmin, logout } = useAuth();
  const { totalItems, wishlist = [] } = useCart();
  const { data: chatData } = useConversations(isAuthenticated);
  const unreadMessages = chatData?.totalUnread || 0;
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* Brand Logo */}
        <Link to="/" className="nav-brand">
          <Sparkles size={24} strokeWidth={2.4} color="#264E36" />
          <span>ReWear</span>
        </Link>

        {/* Center Nav Links */}
        <nav>
          <ul className="nav-links">
            <li>
              <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Marketplace
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/stylist"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <Wand2 size={16} />
                Personal Stylist
              </NavLink>
            </li>
            {isAdmin && (
              <li>
                <NavLink
                  to="/admin/dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  <ShieldCheck size={17} />
                  Admin Console
                </NavLink>
              </li>
            )}
            {isSeller && (
              <>
                <li>
                  <NavLink
                    to="/seller/dashboard"
                    className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                  >
                    <LayoutDashboard size={17} />
                    Seller Hub
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/seller/products/new"
                    className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                  >
                    <PlusCircle size={17} />
                    List Product
                  </NavLink>
                </li>
              </>
            )}
            {isBuyer && (
              <li>
                <NavLink
                  to="/buyer/dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  <Package size={17} />
                  My Orders
                </NavLink>
              </li>
            )}
          </ul>
        </nav>

        {/* Right Actions */}
        <div className="nav-actions">
          {/* Messages Icon (Authenticated Users) */}
          {isAuthenticated && (
            <Link to="/messages" className="cart-icon-btn" title="Messages">
              <MessageSquare size={20} />
              {unreadMessages > 0 && <span className="cart-badge">{unreadMessages}</span>}
            </Link>
          )}

          {/* Wishlist Icon */}
          <Link to="/wishlist" className="cart-icon-btn" title="Saved Wishlist">
            <Heart size={20} />
            {wishlist.length > 0 && <span className="cart-badge">{wishlist.length}</span>}
          </Link>

          {/* Cart Icon */}
          <Link to="/cart" className="cart-icon-btn" title="View Bag">
            <ShoppingBag size={20} />
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </Link>

          {/* Auth State */}
          {isAuthenticated ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{user.name}</span>
                <span
                  className={`badge ${isSeller || isAdmin ? "badge-tag" : "badge-condition"}`}
                  style={{ fontSize: "0.7rem", padding: "1px 6px" }}
                >
                  {user.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                title="Log out"
                style={{ padding: "0.45rem 0.65rem" }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <LogIn size={15} />
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                <User size={15} />
                Join
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
