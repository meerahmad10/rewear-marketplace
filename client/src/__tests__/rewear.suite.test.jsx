import React from "react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import BuyerDashboard from "../pages/BuyerDashboard";
import SellerDashboard from "../pages/SellerDashboard";
import PersonalStylist from "../pages/PersonalStylist";
import ProductForm from "../components/ProductForm";
import CompleteOutfitSection from "../components/CompleteOutfitSection";
import { AuthContext } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { useBuyerOrders } from "../hooks/useOrders";
import { useProducts } from "../hooks/useProducts";
import { orderService } from "../services/orderService";
import { productService } from "../services/productService";
import { sellerService } from "../services/sellerService";
import { stylistService } from "../services/stylistService";

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0
      }
    }
  });
}

function renderWithProviders(ui, { user = null } = {}) {
  const testQueryClient = createTestQueryClient();
  const mockAuthValue = {
    user,
    token: user ? "mock-jwt-token" : null,
    loading: false,
    isAuthenticated: Boolean(user),
    isBuyer: user?.role === "Buyer",
    isSeller: user?.role === "Seller",
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
  };

  return render(
    <QueryClientProvider client={testQueryClient}>
      <MemoryRouter>
        <AuthContext.Provider value={mockAuthValue}>
          <CartProvider>{ui}</CartProvider>
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const mockBuyer = {
  id: "buyer-101",
  name: "Hamza Khan",
  email: "hamza@rewear.pk",
  role: "Buyer",
  createdAt: "2026-09-01T10:00:00.000Z"
};

const mockSeller = {
  id: "seller-202",
  name: "Mir",
  email: "mir@rewear.pk",
  role: "Seller",
  createdAt: "2026-09-02T10:00:00.000Z"
};

const sampleOrders = [
  {
    id: "ord-1",
    orderNumber: "RW-1001",
    totalAmount: 1600,
    status: "Completed",
    orderDate: "2026-10-09T17:30:00.000Z",
    items: [
      {
        productId: "prod-2",
        title: "Minimalist Heavyweight Crewneck T-Shirt",
        category: "T-shirts",
        size: "M",
        price: 1600,
        quantity: 1
      }
    ]
  },
  {
    id: "ord-2",
    orderNumber: "RW-1002",
    totalAmount: 3800,
    status: "Placed",
    orderDate: "2026-10-12T11:00:00.000Z",
    items: [
      {
        productId: "prod-4",
        title: "Raw Selvedge Straight-Leg Jeans",
        category: "Jeans",
        size: "32",
        price: 3800,
        quantity: 1
      }
    ]
  }
];

describe("ReWear Frontend Testing Suite (Vitest + React Testing Library)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Component Test 1: BuyerDashboard heading & authenticated user info
  test("1. Component Test 1: BuyerDashboard renders heading and authenticated buyer information", async () => {
    vi.spyOn(orderService, "getMyOrders").mockResolvedValue({
      success: true,
      data: sampleOrders
    });

    renderWithProviders(<BuyerDashboard />, { user: mockBuyer });

    expect(
      screen.getByRole("heading", { name: /Buyer Wardrobe Dashboard/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Hamza Khan")).toBeInTheDocument();
    expect(screen.getByText(/hamza@rewear\.pk/i)).toBeInTheDocument();
    expect(screen.getByText("Buyer")).toBeInTheDocument();
  });

  // 2. Component Test 2: BuyerDashboard & SellerDashboard table records and calculated totals
  test("2. Component Test 2: Dashboards display structured garment records, codes, prices, and calculated totals", async () => {
    vi.spyOn(orderService, "getMyOrders").mockResolvedValue({
      success: true,
      data: sampleOrders
    });

    const { unmount } = renderWithProviders(<BuyerDashboard />, { user: mockBuyer });

    await waitFor(() => {
      expect(screen.getByRole("table", { name: /Purchased Garments Table/i })).toBeInTheDocument();
    });

    expect(screen.getByText("RW-1001")).toBeInTheDocument();
    expect(screen.getByText("RW-1002")).toBeInTheDocument();
    expect(
      screen.getAllByText("Minimalist Heavyweight Crewneck T-Shirt").length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Raw Selvedge Straight-Leg Jeans").length
    ).toBeGreaterThan(0);

    // Total spent across RW-1001 (1600) + RW-1002 (3800) = Rs. 5,400 and 2 garments
    expect(screen.getByTestId("total-spent")).toHaveTextContent("Rs. 5,400");
    expect(screen.getByTestId("total-garments")).toHaveTextContent("2");

    unmount();

    // Also verify SellerDashboard renders listings table and StockBar
    vi.spyOn(sellerService, "getDashboardData").mockResolvedValue({
      success: true,
      data: {
        metrics: {
          activeListings: 1,
          availableInventory: 3,
          totalSoldUnits: 2,
          totalRevenue: 6400,
          totalListingsCount: 1
        },
        products: [
          {
            id: "prod-501",
            productCode: "RW-501",
            title: "Vintage Washed Denim Trucker Jacket",
            category: "Jackets",
            size: "L",
            condition: "Good",
            price: 4500,
            quantity: 3,
            initialQuantity: 5,
            status: "available"
          }
        ]
      }
    });
    vi.spyOn(sellerService, "getSellerOrders").mockResolvedValue({
      success: true,
      data: []
    });

    renderWithProviders(<SellerDashboard />, { user: mockSeller });

    await waitFor(() => {
      expect(screen.getByText("RW-501")).toBeInTheDocument();
    });
    expect(screen.getByText("Vintage Washed Denim Trucker Jacket")).toBeInTheDocument();
    expect(screen.getByTestId("stock-bar")).toHaveTextContent("3 / 5 available");
  });

  // 3. Form Validation Test 1: Empty required fields prevented
  test("3. Form Validation Test 1: ProductForm prevents submission when required fields are empty and shows validation messages", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(<ProductForm onSubmit={handleSubmit} submitLabel="Publish Listing" />);

    await user.click(screen.getByRole("button", { name: /Publish Listing/i }));

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Product title is required.")).toBeInTheDocument();
    expect(screen.getByText("Product description is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Price must be a valid positive number greater than 0.")
    ).toBeInTheDocument();
  });

  // 4. Form Validation Test 2: Rejects invalid field formats / values
  test("4. Form Validation Test 2: ProductForm rejects invalid inputs (short title, short description, negative price)", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(<ProductForm onSubmit={handleSubmit} submitLabel="Publish Listing" />);

    await user.type(screen.getByLabelText(/Product Title/i), "Hi");
    await user.type(screen.getByLabelText(/Description/i), "Too short");
    await user.type(screen.getByLabelText(/Price/i), "-250");

    await user.click(screen.getByRole("button", { name: /Publish Listing/i }));

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText("Product title must be at least 3 characters.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Description must be at least 10 characters.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Price must be a valid positive number greater than 0.")
    ).toBeInTheDocument();
  });

  // 5. Data Hook Success Test: useBuyerOrders & useProducts TanStack Query hooks
  test("5. Data Hook Success Test: useBuyerOrders and useProducts successfully fetch and return API records", async () => {
    vi.spyOn(orderService, "getMyOrders").mockResolvedValue({
      success: true,
      data: sampleOrders
    });
    vi.spyOn(productService, "getProducts").mockResolvedValue({
      success: true,
      data: [{ id: "p-1", productCode: "RW-101", title: "Denim Jacket", price: 4500 }]
    });

    const queryClient = createTestQueryClient();
    const wrapper = ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result: ordersHook } = renderHook(() => useBuyerOrders("buyer-101"), { wrapper });
    await waitFor(() => expect(ordersHook.current.isSuccess).toBe(true));
    expect(ordersHook.current.data).toHaveLength(2);
    expect(ordersHook.current.data[0].orderNumber).toBe("RW-1001");

    const { result: productsHook } = renderHook(
      () => useProducts({ category: "Jackets" }),
      { wrapper }
    );
    await waitFor(() => expect(productsHook.current.isSuccess).toBe(true));
    expect(productsHook.current.data[0].productCode).toBe("RW-101");
  });

  // 6. Data Hook Failure Test: useBuyerOrders handles API error and BuyerDashboard surfaces error UI
  test("6. Data Hook Failure Test: useBuyerOrders returns error state on API failure and BuyerDashboard renders error message", async () => {
    vi.spyOn(orderService, "getMyOrders").mockRejectedValue(
      new Error("Backend database service temporarily unavailable.")
    );

    const queryClient = createTestQueryClient();
    const wrapper = ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useBuyerOrders("buyer-101"), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error.message).toBe(
      "Backend database service temporarily unavailable."
    );

    renderWithProviders(<BuyerDashboard />, { user: mockBuyer });
    await waitFor(() => {
      expect(
        screen.getByText(/Backend database service temporarily unavailable\./i)
      ).toBeInTheDocument();
    });
  });

  // 7. On-Demand Complete-the-Outfit Button & Clean Non-Technical Labels
  test("7. CompleteOutfitSection waits for user button click before fetching and omits CNN/ONNX jargon", async () => {
    const user = userEvent.setup();
    const outfitSpy = vi.spyOn(productService, "getCompleteOutfit").mockResolvedValue({
      success: true,
      data: {
        isApparel: true,
        sectionTitle: "Complete the Outfit",
        anchorProduct: {
          id: "p-anchor",
          gender: "Men",
          detectedStyle: "Smart-Casual",
          detectedColorPalette: "Charcoal / Dark Neutral"
        },
        recommendations: [
          {
            slot: "Top",
            matchScore: 94,
            matchReason: "Balanced smart-casual pairing for men's styling.",
            product: {
              id: "p-rec-1",
              title: "Men's Classic Oxford Shirt",
              category: "Shirts",
              gender: "Men",
              size: "L",
              price: 2400
            }
          }
        ],
        bundleSummary: {
          recommendedCount: 1,
          totalOutfitPieces: 2,
          completeOutfitTotal: 5600
        }
      }
    });

    renderWithProviders(
      <CompleteOutfitSection
        anchorProduct={{
          id: "p-anchor",
          title: "Men's Charcoal Trousers",
          category: "Trousers",
          price: 3200,
          quantity: 2,
          status: "available"
        }}
      />
    );

    // Must NOT call API before button click
    expect(outfitSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Complete the Outfit/i }));
    expect(outfitSpy).toHaveBeenCalledWith("p-anchor");

    await waitFor(() => {
      expect(screen.getByText("Men's Classic Oxford Shirt")).toBeInTheDocument();
    });

    expect(screen.queryByText(/CNN/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ONNX/i)).not.toBeInTheDocument();
  });

  // 8. Personal Body & Skin-Tone Stylist UI Test
  test("8. PersonalStylist submits height, weight, body type & skin tone and renders tailored outfit", async () => {
    const user = userEvent.setup();
    vi.spyOn(stylistService, "getRecommendations").mockResolvedValue({
      success: true,
      data: {
        profileSummary: {
          gender: "Men",
          heightCm: 174,
          weightKg: 72,
          bodyType: "Regular",
          skinToneLabel: "Wheatish / Warm Undertone",
          recommendedTopSize: "M",
          recommendedWaistSize: "32",
          flatteringColors: ["Olive & Emerald Green", "Bone & Ivory Cream"],
          stylingTip: "Classic tailored proportions suit a balanced frame."
        },
        curatedOutfit: [
          {
            slot: "Shirt / Top",
            matchScore: 95,
            whyItFitsYou: "Ideal size M for your build • Olive flatters warm skin tone.",
            product: {
              id: "p-olive-1",
              title: "Men's Olive Linen Shirt",
              category: "Shirts",
              size: "M",
              price: 2600
            }
          }
        ],
        outfitSummary: { pieceCount: 1, totalPrice: 2600 },
        moreForYou: []
      }
    });

    renderWithProviders(<PersonalStylist />);

    await user.click(screen.getByRole("button", { name: /Suggest Clothes For Me/i }));

    await waitFor(() => {
      expect(screen.getByText(/Tops: M/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Men's Olive Linen Shirt")).toBeInTheDocument();
  });
});
