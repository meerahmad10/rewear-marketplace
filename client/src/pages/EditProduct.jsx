import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ProductForm from "../components/ProductForm";
import { useProductDetails, useUpdateProduct } from "../hooks/useProducts";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import LoadingState from "../components/LoadingState";
import ErrorMessage from "../components/ErrorMessage";

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useCart();

  const { data: product, isLoading, isError, error: loadError } = useProductDetails(id);
  const updateProductMutation = useUpdateProduct();
  const [submitError, setSubmitError] = useState(null);

  const handleSubmit = async (productData) => {
    setSubmitError(null);
    try {
      await updateProductMutation.mutateAsync({ id, productData });
      showToast("Listing updated successfully!", "success");
      navigate("/seller/dashboard");
    } catch (err) {
      setSubmitError(err.message || "Update failed.");
    }
  };

  if (isLoading) return <LoadingState message="Loading listing data..." />;

  const isUnauthorizedOwner =
    product && user?.role !== "Admin" && product.sellerId !== user?.id;

  const displayError =
    submitError ||
    (isError ? loadError?.message : null) ||
    (isUnauthorizedOwner ? "Unauthorized: You do not own this listing." : null);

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
            Edit Listing
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
            Update your item description, price, condition, or available stock quantity.
          </p>
        </div>

        {displayError && <ErrorMessage message={displayError} />}

        {product && !isUnauthorizedOwner && (
          <ProductForm
            initialValues={product}
            onSubmit={handleSubmit}
            isSubmitting={updateProductMutation.isPending}
            submitLabel="Save Changes"
          />
        )}
      </div>
    </div>
  );
}
