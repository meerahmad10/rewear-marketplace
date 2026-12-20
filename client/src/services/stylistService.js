import { apiRequest } from "./api.js";

export const stylistService = {
  async getRecommendations(profile) {
    return apiRequest("/api/stylist/recommend", {
      method: "POST",
      body: profile
    });
  }
};
