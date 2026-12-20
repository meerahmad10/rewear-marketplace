import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function ErrorMessage({ message = "Something went wrong.", onRetry }) {
  return (
    <div className="alert alert-error" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
        <AlertCircle size={18} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-danger-outline btn-sm" style={{ padding: "0.25rem 0.6rem" }}>
          <RotateCcw size={13} /> Retry
        </button>
      )}
    </div>
  );
}
