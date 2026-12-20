import { apiRequest } from "./api.js";

export const sellerService = {
  async getDashboardData() {
    return apiRequest("/api/seller/products");
  },

  async getSellerOrders() {
    return apiRequest("/api/seller/orders");
  },

  async updateOrderStatus(orderId, status) {
    return apiRequest(`/api/seller/orders/${orderId}/status`, {
      method: "PATCH",
      body: { status }
    });
  },

  async getAdminOverview() {
    return apiRequest("/api/admin/overview");
  }
};
