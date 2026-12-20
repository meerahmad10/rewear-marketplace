import { apiRequest } from "./api.js";

export const productService = {
  async getProducts(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "" && val !== "All") {
        query.append(key, val);
      }
    });

    const queryString = query.toString() ? `?${query.toString()}` : "";
    return apiRequest(`/api/products${queryString}`);
  },

  async getProductById(id) {
    return apiRequest(`/api/products/${id}`);
  },

  async getCompleteOutfit(id) {
    return apiRequest(`/api/products/${id}/complete-outfit`);
  },

  async createProduct(productData) {
    return apiRequest("/api/products", {
      method: "POST",
      body: productData
    });
  },

  async updateProduct(id, productData) {
    return apiRequest(`/api/products/${id}`, {
      method: "PUT",
      body: productData
    });
  },

  async patchProduct(id, partialData) {
    return apiRequest(`/api/products/${id}`, {
      method: "PATCH",
      body: partialData
    });
  },

  async toggleStatus(id, status) {
    return apiRequest(`/api/products/${id}/status`, {
      method: "PATCH",
      body: status ? { status } : {}
    });
  },

  async deleteProduct(id) {
    return apiRequest(`/api/products/${id}`, {
      method: "DELETE"
    });
  },

  async uploadProductImage(file) {
    const BASE_URL = import.meta.env.VITE_API_URL || "";
    const token = localStorage.getItem("rewear_token");
    const formData = new FormData();
    formData.append("image", file);

    const headers = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}/api/upload/image`, {
      method: "POST",
      credentials: "include",
      headers,
      body: formData
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success) {
      throw new Error(data?.message || "Failed to upload photo to Cloudinary.");
    }
    return data.data;
  }
};
