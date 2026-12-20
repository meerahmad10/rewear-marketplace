import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { sellerService } from "../services/sellerService";

export function useSellerDashboard(userId) {
  return useQuery({
    queryKey: ["seller-dashboard", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const res = await sellerService.getDashboardData();
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Failed to load seller inventory metrics.");
      }
      return res.data;
    }
  });
}

export function useSellerOrders(userId) {
  return useQuery({
    queryKey: ["seller-orders", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const res = await sellerService.getSellerOrders();
      if (!res?.success) {
        throw new Error(res?.message || "Failed to load seller customer orders.");
      }
      return res.data || [];
    }
  });
}

export function useUpdateSellerOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, status }) => {
      const res = await sellerService.updateOrderStatus(orderId, status);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to update order status.");
      }
      return res.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["seller-orders"] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  });
}

export function useAdminOverview(enabled = true) {
  return useQuery({
    queryKey: ["admin-overview"],
    enabled,
    queryFn: async () => {
      const res = await sellerService.getAdminOverview();
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Failed to load admin overview.");
      }
      return res.data;
    }
  });
}
