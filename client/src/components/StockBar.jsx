import React from "react";

export default function StockBar({ quantity = 0, initialQuantity = 1, compact = false }) {
  const safeMax = Math.max(initialQuantity || quantity || 1, quantity, 1);
  const safeQty = Math.max(0, quantity);
  const pct = safeQty === 0 ? 0 : Math.min(100, Math.round((safeQty / safeMax) * 100));

  let barColor = "var(--color-primary)";
  let label = `${safeQty} / ${safeMax} available`;

  if (safeQty === 0) {
    barColor = "var(--color-danger, #b91c1c)";
    label = "Sold out (0 left)";
  } else if (safeQty === 1) {
    barColor = "#d97706"; // Amber urgency for last item
    label = `Last piece (1 / ${safeMax})`;
  }

  return (
    <div style={{ minWidth: compact ? "105px" : "150px" }} data-testid="stock-bar">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: compact ? "0.73rem" : "0.78rem",
          color: "var(--text-muted)",
          marginBottom: "0.28rem",
          fontWeight: 600
        }}
      >
        <span>{label}</span>
        {!compact && <span>{pct}%</span>}
      </div>
      <div
        style={{
          width: "100%",
          height: compact ? "6px" : "8px",
          background: "var(--border-color, #e5e3dc)",
          borderRadius: "999px",
          overflow: "hidden"
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: barColor,
            borderRadius: "999px",
            transition: "width 0.3s ease"
          }}
        />
      </div>
    </div>
  );
}
