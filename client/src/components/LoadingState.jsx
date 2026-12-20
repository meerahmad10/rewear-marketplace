import React from "react";
import { Loader2 } from "lucide-react";

export default function LoadingState({ message = "Loading items..." }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "5rem 1rem",
      gap: "1rem",
      color: "var(--text-muted)"
    }}>
      <Loader2 size={36} color="var(--color-primary)" className="spin-animation" style={{ animation: "spin 1s linear infinite" }} />
      <p style={{ fontSize: "0.95rem", fontWeight: 500 }}>{message}</p>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
