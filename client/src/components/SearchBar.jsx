import React from "react";
import { Search, X } from "lucide-react";

export default function SearchBar({ value, onChange, onClear, placeholder = "Search curated fashion by name, description, brand..." }) {
  const handleSubmit = (e) => {
    e.preventDefault();
  };

  return (
    <form onSubmit={handleSubmit} style={{ position: "relative", width: "100%" }}>
      <div style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-light)", pointerEvents: "none" }}>
        <Search size={18} />
      </div>
      <input
        type="text"
        className="form-input"
        style={{ paddingLeft: "42px", paddingRight: value ? "40px" : "16px", height: "46px", fontSize: "0.95rem" }}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          style={{
            position: "absolute",
            right: "12px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "transparent",
            border: "none",
            color: "var(--text-light)",
            cursor: "pointer",
            padding: "4px"
          }}
          title="Clear search"
        >
          <X size={16} />
        </button>
      )}
    </form>
  );
}
