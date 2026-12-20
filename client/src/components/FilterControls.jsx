import React from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";

const GENDERS = ["All", "Men", "Women", "Unisex"];
const SIZES = ["All", "XS", "S", "M", "L", "XL", "28", "30", "32", "34", "38", "40", "42", "One Size", "Hardcover", "Paperback"];
const CONDITIONS = ["All", "New with Tags", "Like New", "Good", "Fair"];

export default function FilterControls({
  filters,
  onFilterChange,
  onResetFilters
}) {
  const hasActiveFilters =
    filters.category ||
    filters.gender ||
    filters.size ||
    filters.condition ||
    filters.minPrice ||
    filters.maxPrice ||
    (filters.sort && filters.sort !== "newest");

  return (
    <div style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border-color)",
      borderRadius: "var(--radius-md)",
      padding: "1.25rem",
      marginBottom: "2rem"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600, fontSize: "0.95rem" }}>
          <SlidersHorizontal size={18} color="var(--color-primary)" />
          <span>Filter & Refine</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="btn btn-secondary btn-sm"
            style={{ fontSize: "0.78rem", padding: "0.3rem 0.6rem" }}
          >
            <RotateCcw size={13} />
            Reset Filters
          </button>
        )}
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
        gap: "1rem",
        alignItems: "flex-end"
      }}>
        {/* Gender */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: "0.8rem" }}>Department / Gender</label>
          <select
            className="form-select"
            value={filters.gender || "All"}
            onChange={(e) => onFilterChange("gender", e.target.value === "All" ? "" : e.target.value)}
            style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        {/* Size */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: "0.8rem" }}>Size</label>
          <select
            className="form-select"
            value={filters.size || "All"}
            onChange={(e) => onFilterChange("size", e.target.value === "All" ? "" : e.target.value)}
            style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
          >
            {SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Condition */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: "0.8rem" }}>Condition</label>
          <select
            className="form-select"
            value={filters.condition || "All"}
            onChange={(e) => onFilterChange("condition", e.target.value === "All" ? "" : e.target.value)}
            style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
          >
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Min Price */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: "0.8rem" }}>Min Price (Rs.)</label>
          <input
            type="number"
            min="0"
            placeholder="0"
            className="form-input"
            value={filters.minPrice || ""}
            onChange={(e) => onFilterChange("minPrice", e.target.value)}
            style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
          />
        </div>

        {/* Max Price */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: "0.8rem" }}>Max Price (Rs.)</label>
          <input
            type="number"
            min="0"
            placeholder="No limit"
            className="form-input"
            value={filters.maxPrice || ""}
            onChange={(e) => onFilterChange("maxPrice", e.target.value)}
            style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
          />
        </div>

        {/* Sort By */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: "0.8rem" }}>Sort by</label>
          <select
            className="form-select"
            value={filters.sort || "newest"}
            onChange={(e) => onFilterChange("sort", e.target.value)}
            style={{ fontSize: "0.85rem", padding: "0.5rem 0.75rem" }}
          >
            <option value="newest">Newest Listed</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>
    </div>
  );
}
