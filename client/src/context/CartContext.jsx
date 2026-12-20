import React, { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem("rewear_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem("rewear_wishlist");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem("rewear_cart", JSON.stringify(items));
    } catch (e) {
      console.warn("Could not save cart to localStorage", e);
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem("rewear_wishlist", JSON.stringify(wishlist));
    } catch (e) {
      console.warn("Could not save wishlist to localStorage", e);
    }
  }, [wishlist]);

  const showToast = (message, type = "info") => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const addToCart = (product, requestedQty = 1) => {
    if (!product || product.status !== "available" || product.quantity <= 0) {
      showToast("This item is currently sold out or unavailable.", "error");
      return false;
    }

    let success = false;

    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex((item) => item.product.id === product.id);

      if (existingIndex > -1) {
        const currentQty = prevItems[existingIndex].quantity;
        const newQty = currentQty + requestedQty;

        if (newQty > product.quantity) {
          showToast(`Cannot add more. Only ${product.quantity} available in stock.`, "error");
          return prevItems;
        }

        const updated = [...prevItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
          product // update with newest product data
        };
        showToast(`Updated "${product.title}" quantity to ${newQty}`, "success");
        success = true;
        return updated;
      } else {
        if (requestedQty > product.quantity) {
          showToast(`Only ${product.quantity} item(s) available in stock.`, "error");
          return prevItems;
        }

        showToast(`Added "${product.title}" to your cart!`, "success");
        success = true;
        return [...prevItems, { product, quantity: requestedQty }];
      }
    });

    return success;
  };

  const updateQuantity = (productId, newQty) => {
    const qty = parseInt(newQty, 10);
    if (isNaN(qty) || qty <= 0) {
      removeFromCart(productId);
      return;
    }

    setItems((prevItems) => {
      return prevItems.map((item) => {
        if (item.product.id === productId) {
          if (qty > item.product.quantity) {
            showToast(`Capped at maximum available stock (${item.product.quantity})`, "warning");
            return { ...item, quantity: item.product.quantity };
          }
          return { ...item, quantity: qty };
        }
        return item;
      });
    });
  };

  const removeFromCart = (productId) => {
    setItems((prevItems) => prevItems.filter((item) => item.product.id !== productId));
    showToast("Item removed from cart.", "info");
  };

  const clearCart = () => {
    setItems([]);
  };

  const toggleWishlist = (product) => {
    if (!product?.id) return;
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        showToast(`Removed "${product.title}" from Saved Items.`, "info");
        return prev.filter((p) => p.id !== product.id);
      }
      showToast(`Saved "${product.title}" to your Wishlist!`, "success");
      return [product, ...prev];
    });
  };

  const isWishlisted = (productId) => wishlist.some((p) => p.id === productId);

  const clearWishlist = () => setWishlist([]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalPrice,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        isWishlisted,
        clearWishlist,
        toast,
        showToast
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
