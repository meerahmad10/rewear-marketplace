import { apiRequest } from "./api.js";

export const chatService = {
  async getConversations() {
    return apiRequest("/api/chats");
  },

  async startConversation({ sellerId, productId, initialMessage }) {
    return apiRequest("/api/chats/start", {
      method: "POST",
      body: { sellerId, productId, initialMessage }
    });
  },

  async getMessages(conversationId) {
    return apiRequest(`/api/chats/${conversationId}/messages`);
  },

  async sendMessage(conversationId, text) {
    return apiRequest(`/api/chats/${conversationId}/messages`, {
      method: "POST",
      body: { text }
    });
  }
};
