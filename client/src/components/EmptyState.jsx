import React from "react";
import { Link } from "react-router-dom";
import { Shirt, ShoppingBag, PackageOpen, Sparkles } from "lucide-react";

export default function EmptyState({
  title = "No items found",
  message = "Try adjusting your search filters or check back soon for fresh listings.",
  actionText,
  actionLink,
  onAction,
  icon: Icon = Shirt
}) {
  return (
    <div style={{
      textAlign: "center",
      padding: "4.5rem 1.5rem",
      background: "var(--bg-card)",
      borderRadius: "var(--radius-lg)",
      border: "1px dashed var(--border-color)",
      maxWidth: "520px",
      margin: "2rem auto"
    }}>
      <div style={{
        width: "64px",
        height: "64px",
        borderRadius: "var(--radius-full)",
        background: "var(--bg-secondary)",
        color: "var(--color-primary)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "1.25rem"
      }}>
        <Icon size={30} strokeWidth={1.75} />
      </div>
      <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem" }}>{title}</h3>
      <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
        {message}
      </p>
      {actionText && actionLink && (
        <Link to={actionLink} className="btn btn-primary">
          {actionText}
        </Link>
      )}
      {actionText && onAction && !actionLink && (
        <button type="button" onClick={onAction} className="btn btn-primary">
          {actionText}
        </button>
      )}
    </div>
  );
}
