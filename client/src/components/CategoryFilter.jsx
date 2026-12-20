import React from "react";

const CATEGORIES = [
  "All",
  "Shirts",
  "T-shirts",
  "Trousers",
  "Jeans",
  "Dresses",
  "Jackets",
  "Shoes",
  "Accessories",
  "Books"
];

export default function CategoryFilter({ selectedCategory, onSelectCategory }) {
  return (
    <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto", paddingBottom: "0.5rem", scrollbarWidth: "none" }}>
      {CATEGORIES.map((cat) => {
        const isSelected = (selectedCategory || "All").toLowerCase() === cat.toLowerCase();
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat === "All" ? "" : cat)}
            className={`btn btn-sm ${isSelected ? "btn-primary" : "btn-secondary"}`}
            style={{
              whiteSpace: "nowrap",
              borderRadius: "var(--radius-full)",
              padding: "0.45rem 1rem",
              fontSize: "0.86rem",
              fontWeight: isSelected ? 600 : 500
            }}
          >
            {cat}
          </button>
        );
      })}
    </div>
  );
}
