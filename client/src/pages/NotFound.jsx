import React from "react";
import { Link } from "react-router-dom";
import { Shirt, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container" style={{ paddingTop: "5rem", paddingBottom: "5rem", textAlign: "center" }}>
      <div style={{ maxWidth: "480px", margin: "0 auto" }}>
        <div style={{
          width: "72px",
          height: "72px",
          borderRadius: "50%",
          background: "var(--bg-secondary)",
          color: "var(--color-primary)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "1.5rem"
        }}>
          <Shirt size={36} />
        </div>

        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>
          404 — Page Not Found
        </h1>

        <p style={{ color: "var(--text-muted)", fontSize: "1rem", lineHeight: 1.6, marginBottom: "2rem" }}>
          The garment or page you were looking for seems to have found another home.
        </p>

        <Link to="/" className="btn btn-primary btn-lg">
          <ArrowLeft size={18} /> Back to Marketplace
        </Link>
      </div>
    </div>
  );
}
