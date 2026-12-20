import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LoadingState from "./LoadingState";

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState message="Checking authorization..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole && !(requiredRole === "Seller" && user.role === "Admin")) {
    // If logged in as wrong role, redirect to appropriate home or show access denied
    return (
      <div className="container" style={{ paddingTop: "4rem", textAlign: "center" }}>
        <div style={{ maxWidth: "500px", margin: "0 auto", background: "#fff", padding: "2rem", borderRadius: "12px", border: "1px solid var(--border-color)" }}>
          <h2 style={{ marginBottom: "0.5rem" }}>Role Access Restricted</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
            This page requires a <strong>{requiredRole}</strong> account. You are currently logged in as a <strong>{user.role}</strong>.
          </p>
          <a href="/" className="btn btn-primary">Return to Marketplace</a>
        </div>
      </div>
    );
  }

  return children;
}
