import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ProductForm from "../components/ProductForm";
import { useCreateProduct } from "../hooks/useProducts";
import { useCart } from "../context/CartContext";
import ErrorMessage from "../components/ErrorMessage";

export default function CreateProduct() {
  const navigate = useNavigate();
  const { showToast } = useCart();
  const [error, setError] = useState(null);
  const createProductMutation = useCreateProduct();

  const handleSubmit = async (productData) => {
    setError(null);
    try {
      await createProductMutation.mutateAsync(productData);
      showToast("Garment listed successfully on the marketplace!", "success");
      navigate("/seller/dashboard");
    } catch (err) {
      setError(err.message || "Failed to create listing.");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "5rem" }}>
      <div style={{ maxWidth: "780px", margin: "0 auto" }}>
        <div style={{ marginBottom: "1.5rem" }}>
          <Link
            to="/seller/dashboard"
            className="btn btn-secondary btn-sm"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <ArrowLeft size={16} /> Back to Seller Hub
          </Link>
        </div>

        <div style={{ marginBottom: "2rem" }}>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "2rem",
              fontWeight: 700,
              marginBottom: "0.4rem"
            }}
          >
            List a Pre-Loved Garment
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
            Provide honest details and high-quality photography to help your clothes find their next
            home.
          </p>
        </div>

        {error && <ErrorMessage message={error} />}

        <ProductForm
          onSubmit={handleSubmit}
          isSubmitting={createProductMutation.isPending}
          submitLabel="Publish Listing"
        />
      </div>
    </div>
  );
}
