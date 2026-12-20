import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Sparkles, ArrowRight, Tag, PlusCircle } from "lucide-react";
import { useProducts } from "../hooks/useProducts";
import ProductCard from "../components/ProductCard";
import SearchBar from "../components/SearchBar";
import CategoryFilter from "../components/CategoryFilter";
import FilterControls from "../components/FilterControls";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const [searchParams] = useSearchParams();
  const { isSeller } = useAuth();

  // Filters state initialized from URL params
  const [filters, setFilters] = useState({
    query: searchParams.get("q") || "",
    category: searchParams.get("category") || "",
    gender: searchParams.get("gender") || "",
    condition: searchParams.get("condition") || "",
    size: searchParams.get("size") || "",
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    sort: searchParams.get("sort") || "newest"
  });

  const {
    data: products = [],
    isLoading: loading,
    isError,
    error: queryError,
    refetch: fetchProducts
  } = useProducts(filters);

  const error = isError ? queryError?.message || "Failed to load products" : null;

  const handleSearchChange = (query) => {
    setFilters((prev) => ({ ...prev, query }));
  };

  const handleSearchClear = () => {
    setFilters((prev) => ({ ...prev, query: "" }));
  };

  const handleCategorySelect = (category) => {
    setFilters((prev) => ({ ...prev, category }));
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      query: "",
      category: "",
      gender: "",
      condition: "",
      size: "",
      minPrice: "",
      maxPrice: "",
      sort: "newest"
    });
  };

  // Featured items (e.g. first 4 available items)
  const featuredProducts = products.filter((p) => p.status === "available").slice(0, 4);

  return (
    <div>
      {/* Hero Section */}
      <section style={{
        backgroundColor: "var(--bg-secondary)",
        borderBottom: "1px solid var(--border-color)",
        padding: "4.5rem 0 3.5rem"
      }}>
        <div className="container" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "3rem", alignItems: "center" }}>
          <div>
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "var(--color-primary-light)",
              color: "var(--color-primary)",
              padding: "0.35rem 0.85rem",
              borderRadius: "var(--radius-full)",
              fontSize: "0.82rem",
              fontWeight: 700,
              marginBottom: "1.25rem"
            }}>
              <Sparkles size={14} />
              SUSTAINABLE C2C FASHION
            </div>

            <h1 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2.2rem, 4vw, 3.4rem)",
              lineHeight: 1.15,
              fontWeight: 700,
              color: "var(--text-main)",
              marginBottom: "1.25rem"
            }}>
              Curate your wardrobe. <br />
              <span style={{ color: "var(--color-primary)", fontStyle: "italic" }}>Rewear the story.</span>
            </h1>

            <p style={{
              color: "var(--text-muted)",
              fontSize: "1.05rem",
              lineHeight: 1.6,
              maxWidth: "520px",
              marginBottom: "2rem"
            }}>
              Discover verified pre-loved fashion from style lovers across the globe. Buy vintage gems, declutter your closet, and help preserve our planet.
            </p>

            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              <a href="#marketplace-listings" className="btn btn-primary btn-lg">
                Explore Marketplace <ArrowRight size={18} />
              </a>

              <Link to="/stylist" className="btn btn-secondary btn-lg">
                <Sparkles size={18} color="var(--color-primary)" /> Find My Fit & Style
              </Link>

              {isSeller && (
                <Link to="/seller/products/new" className="btn btn-secondary btn-lg">
                  <PlusCircle size={18} /> List an Item
                </Link>
              )}
            </div>
          </div>

          {/* Hero Feature Visual */}
          <div style={{
            position: "relative",
            display: "flex",
            justifyContent: "center"
          }}>
            <div style={{
              width: "100%",
              maxWidth: "380px",
              aspectRatio: "3/4",
              borderRadius: "var(--radius-lg)",
              overflow: "hidden",
              boxShadow: "var(--shadow-lg)",
              border: "1px solid var(--border-color)",
              position: "relative"
            }}>
              <img
                src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80"
                alt="Sustainable pre-owned fashion"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
              <div style={{
                position: "absolute",
                bottom: "16px",
                left: "16px",
                right: "16px",
                background: "rgba(255, 255, 255, 0.92)",
                backdropFilter: "blur(6px)",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                boxShadow: "var(--shadow-md)"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--color-primary)", fontWeight: 700 }}>
                      Circular Movement
                    </div>
                    <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-main)" }}>
                      100% Pre-Loved Styles
                    </div>
                  </div>
                  <Tag size={20} color="var(--color-primary)" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Marketplace Area */}
      <div id="marketplace-listings" className="container" style={{ paddingTop: "3rem" }}>
        {/* Search & Categories Bar */}
        <div style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", marginBottom: "1.25rem" }}>
            <SearchBar
              value={filters.query}
              onChange={handleSearchChange}
              onClear={handleSearchClear}
            />
          </div>

          <CategoryFilter
            selectedCategory={filters.category}
            onSelectCategory={handleCategorySelect}
          />
        </div>

        {/* Filter Controls (Collapsible or always visible) */}
        <FilterControls
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
        />

        {/* Featured Section (when not searching specific queries) */}
        {!filters.query && !filters.category && featuredProducts.length > 0 && (
          <div style={{ marginBottom: "3.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "1.5rem" }}>
              <div>
                <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.65rem", fontWeight: 700 }}>
                  Featured Wardrobe Drops
                </h2>
                <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
                  Hand-picked pre-owned garments currently in high demand
                </p>
              </div>
            </div>

            <div className="product-grid">
              {featuredProducts.map((product) => (
                <ProductCard key={`feat-${product.id}`} product={product} />
              ))}
            </div>
          </div>
        )}

        {/* Product Grid Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.65rem", fontWeight: 700 }}>
              {filters.category ? `${filters.category} Collection` : "All Marketplace Listings"}
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
              Showing {products.length} {products.length === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        {/* Content area: Loading / Error / Empty / Grid */}
        {loading ? (
          <LoadingState message="Discovering pre-owned pieces..." />
        ) : error ? (
          <ErrorMessage message={error} onRetry={fetchProducts} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No clothes match your filters"
            message="Try widening your search terms, clearing specific sizes, or checking other categories."
            actionText="Reset All Filters"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Seller Call To Action Banner */}
        <div style={{
          marginTop: "4.5rem",
          background: "var(--color-primary)",
          color: "#fff",
          borderRadius: "var(--radius-lg)",
          padding: "3rem 2rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: "1.25rem"
        }}>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700 }}>
            Have Clothes Sitting in Your Closet?
          </h2>
          <p style={{ maxWidth: "600px", color: "var(--color-primary-subtle)", fontSize: "1.05rem", lineHeight: 1.6 }}>
            Give your loved garments a new home and earn money while reducing fashion waste. Listing takes less than 2 minutes.
          </p>
          <Link
            to={isSeller ? "/seller/products/new" : "/register"}
            className="btn btn-secondary btn-lg"
            style={{ fontWeight: 700, marginTop: "0.5rem" }}
          >
            {isSeller ? "Create a Product Listing" : "Join as a Seller Today"}
          </Link>
        </div>
      </div>
    </div>
  );
}
