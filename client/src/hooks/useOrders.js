import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orderService } from "../services/orderService";

/**
 * Retrieves the authenticated buyer's orders using composite query key ['orders', userId]
 */
export function useBuyerOrders(userId) {
  return useQuery({
    queryKey: ["orders", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const res = await orderService.getMyOrders();
      if (!res?.success) {
        throw new Error(res?.message || "Failed to retrieve buyer order records.");
      }
      return res.data || [];
    }
  });
}

export function useOrderDetails(orderId, initialOrder = null) {
  return useQuery({
    queryKey: ["order", orderId],
    enabled: Boolean(orderId),
    initialData: initialOrder || undefined,
    queryFn: async () => {
      const res = await orderService.getOrderById(orderId);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Order not found.");
      }
      return res.data;
    }
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderPayload) => {
      const res = await orderService.placeOrder(orderPayload);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Failed to place order.");
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["seller-orders"] });
      queryClient.invalidateQueries({ queryKey: ["outfit-recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId) => {
      const res = await orderService.cancelOrder(orderId);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to cancel order.");
      }
      return res.data;
    },
    onSuccess: (_data, orderId) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["seller-orders"] });
      queryClient.invalidateQueries({ queryKey: ["outfit-recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  });
}
