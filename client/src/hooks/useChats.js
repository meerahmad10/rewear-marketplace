import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { chatService } from "../services/chatService";

export function useConversations(enabled = true) {
  return useQuery({
    queryKey: ["chats"],
    enabled,
    refetchInterval: enabled ? 8000 : false,
    queryFn: async () => {
      const res = await chatService.getConversations();
      if (!res?.success) {
        throw new Error(res?.message || "Failed to load conversations.");
      }
      return {
        conversations: res.data || [],
        totalUnread: res.totalUnread || 0
      };
    }
  });
}

export function useConversationMessages(conversationId) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["chat-messages", conversationId],
    enabled: Boolean(conversationId),
    refetchInterval: conversationId ? 3000 : false,
    queryFn: async () => {
      const res = await chatService.getMessages(conversationId);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Failed to load messages.");
      }
      // Refresh unread badge count when opening a conversation
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      return res.data;
    }
  });
}

export function useStartChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const res = await chatService.startConversation(payload);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Could not start conversation.");
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    }
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, text }) => {
      const res = await chatService.sendMessage(conversationId, text);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Failed to send message.");
      }
      return res.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["chat-messages", variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    }
  });
}
