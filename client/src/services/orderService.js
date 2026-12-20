import { apiRequest } from "./api.js";

export const orderService = {
  async placeOrder(payload) {
    return apiRequest("/api/orders", {
      method: "POST",
      body: payload
    });
  },

  async validatePromo({ code, subtotal }) {
    return apiRequest("/api/orders/validate-promo", {
      method: "POST",
      body: { code, subtotal }
    });
  },

  async cancelOrder(id) {
    return apiRequest(`/api/orders/${id}/cancel`, {
      method: "PATCH"
    });
  },

  async getMyOrders() {
    return apiRequest("/api/orders/my");
  },

  async getOrderById(id) {
    return apiRequest(`/api/orders/${id}`);
  }
};
