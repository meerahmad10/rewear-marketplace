import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { productService } from "../services/productService";

export function useProducts(filters = {}) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      const res = await productService.getProducts(filters);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to load marketplace listings.");
      }
      return res.data || [];
    }
  });
}

export function useProductDetails(productId) {
  return useQuery({
    queryKey: ["product", productId],
    enabled: Boolean(productId),
    queryFn: async () => {
      const res = await productService.getProductById(productId);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Product not found.");
      }
      return res.data;
    }
  });
}

export function useCompleteOutfit(productId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ["outfit-recommendations", productId],
    enabled: Boolean(productId) && enabled,
    queryFn: async () => {
      const res = await productService.getCompleteOutfit(productId);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Could not generate outfit recommendations.");
      }
      return res.data;
    }
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (productData) => {
      const res = await productService.createProduct(productData);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to create listing.");
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["outfit-recommendations"] });
    }
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, productData }) => {
      const res = await productService.updateProduct(id, productData);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to update listing.");
      }
      return res.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["outfit-recommendations"] });
    }
  });
}

export function usePatchProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, partialData }) => {
      const res = await productService.patchProduct(id, partialData);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to update listing.");
      }
      return res.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["outfit-recommendations"] });
    }
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const res = await productService.deleteProduct(id);
      if (!res?.success) {
        throw new Error(res?.message || "Failed to delete listing.");
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["outfit-recommendations"] });
    }
  });
}
