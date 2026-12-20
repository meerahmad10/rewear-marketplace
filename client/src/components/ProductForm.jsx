import React, { useState, useRef } from "react";
import { Save, UploadCloud, CheckCircle2 } from "lucide-react";
import { productService } from "../services/productService";

const CATEGORIES = [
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

const GENDERS = ["Men", "Women", "Unisex"];

const CONDITIONS = [
  "New with Tags",
  "Like New",
  "Good",
  "Fair"
];

const SAMPLE_PRESETS = [
  {
    name: "Classic Denim",
    url: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Cotton Tee",
    url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Trench Coat",
    url: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Sneakers",
    url: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=800&q=80"
  }
];

export default function ProductForm({
  initialValues = {},
  onSubmit,
  isSubmitting = false,
  submitLabel = "Save Product"
}) {
  const [formData, setFormData] = useState({
    title: initialValues.title || "",
    description: initialValues.description || "",
    category: initialValues.category || "Shirts",
    gender: initialValues.gender || "Unisex",
    size: initialValues.size || "M",
    condition: initialValues.condition || "Like New",
    price: initialValues.price !== undefined ? initialValues.price : "",
    quantity: initialValues.quantity !== undefined ? initialValues.quantity : 1,
    imageUrl: initialValues.imageUrl || ""
  });

  const [errors, setErrors] = useState({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const validate = () => {
    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = "Product title is required.";
    } else if (formData.title.trim().length < 3) {
      newErrors.title = "Product title must be at least 3 characters.";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Product description is required.";
    } else if (formData.description.trim().length < 10) {
      newErrors.description = "Description must be at least 10 characters.";
    }

    if (!formData.size.trim()) {
      newErrors.size = "Size is required (e.g., S, M, L, 32).";
    }

    if (!CATEGORIES.includes(formData.category)) {
      newErrors.category = "Please select a valid category.";
    }

    const numPrice = parseFloat(formData.price);
    if (isNaN(numPrice) || numPrice <= 0) {
      newErrors.price = "Price must be a valid positive number greater than 0.";
    }

    const numQty = Number(formData.quantity);
    if (formData.quantity === "" || !Number.isInteger(numQty) || numQty < 0) {
      newErrors.quantity = "Quantity must be a non-negative integer.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "category" && value === "Dresses") {
        next.gender = "Women";
      } else if (field === "category" && value === "Books") {
        next.gender = "Unisex";
        if (["S", "M", "L", "XL"].includes(prev.size)) {
          next.size = "Paperback";
        }
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validMimes.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: "Only JPEG, PNG, and WebP photos are supported."
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: "Photo size cannot exceed 5 MB."
      }));
      return;
    }

    setUploadingImage(true);
    setUploadSuccess(false);
    setErrors((prev) => ({ ...prev, imageUrl: null }));

    try {
      const uploaded = await productService.uploadProductImage(file);
      if (uploaded?.imageUrl) {
        handleChange("imageUrl", uploaded.imageUrl);
        setUploadSuccess(true);
      }
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: err.message || "Cloudinary photo upload failed."
      }));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      ...formData,
      price: parseFloat(formData.price),
      quantity: parseInt(formData.quantity, 10)
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      style={{
        background: "var(--bg-card)",
        padding: "2rem",
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--border-color)"
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Title */}
        <div className="form-group" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="product-title" className="form-label">
            Product Title *
          </label>
          <input
            id="product-title"
            type="text"
            className="form-input"
            placeholder="e.g. Vintage 90s Leather Biker Jacket"
            value={formData.title}
            onChange={(e) => handleChange("title", e.target.value)}
          />
          {errors.title && (
            <div className="form-error" role="alert">
              {errors.title}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="form-group" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="product-description" className="form-label">
            Description *
          </label>
          <textarea
            id="product-description"
            className="form-textarea"
            placeholder="Describe the fabric, fit, era, any wear or flaws, and why you loved it..."
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
          />
          {errors.description && (
            <div className="form-error" role="alert">
              {errors.description}
            </div>
          )}
        </div>

        {/* Category */}
        <div className="form-group">
          <label htmlFor="product-category" className="form-label">
            Category *
          </label>
          <select
            id="product-category"
            className="form-select"
            value={formData.category}
            onChange={(e) => handleChange("category", e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.category && (
            <div className="form-error" role="alert">
              {errors.category}
            </div>
          )}
        </div>

        {/* Gender / Department */}
        <div className="form-group">
          <label htmlFor="product-gender" className="form-label">
            Department / Gender *
          </label>
          <select
            id="product-gender"
            className="form-select"
            value={formData.gender}
            disabled={formData.category === "Dresses" || formData.category === "Books"}
            onChange={(e) => handleChange("gender", e.target.value)}
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        {/* Size */}
        <div className="form-group">
          <label htmlFor="product-size" className="form-label">
            Size *
          </label>
          <input
            id="product-size"
            type="text"
            className="form-input"
            placeholder="e.g. S, M, L, XL, 32, 42"
            value={formData.size}
            onChange={(e) => handleChange("size", e.target.value)}
          />
          {errors.size && (
            <div className="form-error" role="alert">
              {errors.size}
            </div>
          )}
        </div>

        {/* Condition */}
        <div className="form-group">
          <label htmlFor="product-condition" className="form-label">
            Condition *
          </label>
          <select
            id="product-condition"
            className="form-select"
            value={formData.condition}
            onChange={(e) => handleChange("condition", e.target.value)}
          >
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Price */}
        <div className="form-group">
          <label htmlFor="product-price" className="form-label">
            Price (PKR / Rs.) *
          </label>
          <input
            id="product-price"
            type="number"
            step="1"
            min="1"
            className="form-input"
            placeholder="e.g. 2500"
            value={formData.price}
            onChange={(e) => handleChange("price", e.target.value)}
          />
          {errors.price && (
            <div className="form-error" role="alert">
              {errors.price}
            </div>
          )}
        </div>

        {/* Quantity */}
        <div className="form-group">
          <label htmlFor="product-quantity" className="form-label">
            Inventory Quantity *
          </label>
          <input
            id="product-quantity"
            type="number"
            min="0"
            step="1"
            className="form-input"
            placeholder="e.g. 1"
            value={formData.quantity}
            onChange={(e) => handleChange("quantity", e.target.value)}
          />
          {errors.quantity && (
            <div className="form-error" role="alert">
              {errors.quantity}
            </div>
          )}
        </div>

        {/* Cloudinary Upload + Image URL */}
        <div className="form-group">
          <label htmlFor="product-image-url" className="form-label">
            Garment Photo (Upload or URL)
          </label>

          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.55rem", alignItems: "center" }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileUpload}
              style={{ display: "none" }}
              id="cloudinary-file-input"
            />
            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-secondary btn-sm"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            >
              <UploadCloud size={15} />
              {uploadingImage ? "Uploading to Cloudinary..." : "Upload Photo File"}
            </button>
            {uploadSuccess && (
              <span
                style={{
                  fontSize: "0.76rem",
                  color: "var(--color-success)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.25rem",
                  fontWeight: 600
                }}
              >
                <CheckCircle2 size={14} /> Hosted on Cloudinary CDN
              </span>
            )}
          </div>

          <input
            id="product-image-url"
            type="url"
            className="form-input"
            placeholder="https://res.cloudinary.com/... or https://images.unsplash.com/..."
            value={formData.imageUrl}
            onChange={(e) => {
              setUploadSuccess(false);
              handleChange("imageUrl", e.target.value);
            }}
          />
          {errors.imageUrl && (
            <div className="form-error" role="alert">
              {errors.imageUrl}
            </div>
          )}

          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              marginTop: "0.4rem",
              flexWrap: "wrap",
              alignItems: "center"
            }}
          >
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>Quick presets:</span>
            {SAMPLE_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setUploadSuccess(false);
                  handleChange("imageUrl", p.url);
                }}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: "0.72rem", padding: "0.2rem 0.5rem" }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* Image Preview Box */}
        {formData.imageUrl && (
          <div
            style={{
              gridColumn: "1 / -1",
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              background: "var(--bg-secondary)",
              padding: "1rem",
              borderRadius: "var(--radius-md)"
            }}
          >
            <div
              style={{
                width: "80px",
                height: "96px",
                borderRadius: "6px",
                overflow: "hidden",
                background: "#fff",
                flexShrink: 0
              }}
            >
              <img
                src={formData.imageUrl}
                alt="Preview"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>Live Photo Preview</div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                Ensure your product photo is clear, well-lit, and shows the full garment.
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: "2rem", display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
        <button
          type="submit"
          disabled={isSubmitting || uploadingImage}
          className="btn btn-primary btn-lg"
          style={{ minWidth: "180px" }}
        >
          <Save size={18} />
          {isSubmitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
