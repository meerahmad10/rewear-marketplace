import { apiRequest } from "./api.js";

export const authService = {
  async register(data) {
    return apiRequest("/api/auth/register", {
      method: "POST",
      body: data
    });
  },

  async login(credentials) {
    return apiRequest("/api/auth/login", {
      method: "POST",
      body: credentials
    });
  },

  async getMe() {
    return apiRequest("/api/auth/me");
  },

  async logout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch (e) {
      // Even if network fails, proceed with client cleanup
    }
  }
};
