import { initialUsers, initialProducts, initialOrders } from "./seedData.js";

// Active in-memory storage arrays
let users = [...initialUsers.map(u => ({ ...u }))];
let products = [...initialProducts.map(p => ({ ...p }))];
let orders = [...initialOrders.map(o => ({ ...o }))];
let sessions = new Map(); // token -> userId

// Reset store function (useful for tests or demo resets)
export function resetStore() {
  users = [...initialUsers.map(u => ({ ...u }))];
  products = [...initialProducts.map(p => ({ ...p }))];
  orders = [...initialOrders.map(o => ({ ...o }))];
  sessions.clear();
}

// ---------------- USER OPERATIONS ----------------
export function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

export function findUserByEmail(email) {
  return users.find(u => u.email.toLowerCase() === (email || "").trim().toLowerCase());
}

export function findUserById(id) {
  return users.find(u => u.id === id);
}

export function createUser({ name, email, password, role }) {
  const newUser = {
    id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password, // Demo in-memory only
    role,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  return newUser;
}

// Session tokens (Demo Token-Based Auth)
export function createSession(userId) {
  const token = `rewear_tok_${userId}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  sessions.set(token, userId);
  return token;
}

export function getUserByToken(token) {
  if (!token) return null;
  const userId = sessions.get(token);
  if (!userId) return null;
  return findUserById(userId);
}

export function removeSession(token) {
  if (token) {
    sessions.delete(token);
  }
}

// ---------------- PRODUCT OPERATIONS ----------------
export function getProducts({ query, category, condition, size, minPrice, maxPrice, status, sort }) {
  let result = [...products];

  // Filter by status if specified (default to 'available' if not asked for all)
  if (status) {
    result = result.filter(p => p.status === status);
  }

  // Search keyword (title or description)
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    result = result.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  // Category filter
  if (category && category !== "All") {
    result = result.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  // Condition filter
  if (condition && condition !== "All") {
    result = result.filter(p => p.condition === condition);
  }

  // Size filter
  if (size && size !== "All") {
    result = result.filter(p => p.size.toUpperCase() === size.toUpperCase());
  }

  // Price range
  if (minPrice !== undefined && minPrice !== "") {
    const min = parseFloat(minPrice);
    if (!isNaN(min)) {
      result = result.filter(p => p.price >= min);
    }
  }

  if (maxPrice !== undefined && maxPrice !== "") {
    const max = parseFloat(maxPrice);
    if (!isNaN(max)) {
      result = result.filter(p => p.price <= max);
    }
  }

  // Sorting
  if (sort === "price-asc") {
    result.sort((a, b) => a.price - b.price);
  } else if (sort === "price-desc") {
    result.sort((a, b) => b.price - a.price);
  } else {
    // Default newest
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  return result;
}

export function getProductById(id) {
  return products.find(p => p.id === id);
}

export function createProduct(productData) {
  const newProduct = {
    id: `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ...productData,
    status: productData.quantity > 0 ? "available" : "sold",
    createdAt: new Date().toISOString()
  };
  products.unshift(newProduct);
  return newProduct;
}

export function updateProduct(id, updates) {
  const index = products.findIndex(p => p.id === id);
  if (index === -1) return null;

  const current = products[index];
  const updated = {
    ...current,
    ...updates,
    id: current.id, // prevent id change
    sellerId: current.sellerId, // prevent seller change
    sellerName: current.sellerName
  };

  // Auto-update status if quantity hits 0
  if (typeof updated.quantity === "number") {
    if (updated.quantity <= 0) {
      updated.status = "sold";
      updated.quantity = 0;
    } else if (updates.status) {
      updated.status = updates.status;
    } else if (current.status === "sold" && updated.quantity > 0 && !updates.status) {
      updated.status = "available";
    }
  }

  products[index] = updated;
  return updated;
}

export function deleteProduct(id) {
  const index = products.findIndex(p => p.id === id);
  if (index === -1) return false;
  products.splice(index, 1);
  return true;
}

export function getProductsBySeller(sellerId) {
  return products.filter(p => p.sellerId === sellerId);
}

// ---------------- ORDER OPERATIONS ----------------
export function getOrdersByBuyer(buyerId) {
  return orders
    .filter(o => o.buyerId === buyerId)
    .sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
}

export function getOrdersForSeller(sellerId) {
  return orders
    .filter(o => o.sellerIds && o.sellerIds.includes(sellerId))
    .sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
}

export function getOrderById(id) {
  return orders.find(o => o.id === id);
}

export function createOrder({ buyerId, buyerDetails, items, totalAmount }) {
  const orderId = `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const orderNumber = `RW-${Math.floor(1000 + Math.random() * 9000)}`;

  // Extract unique seller IDs
  const sellerIds = [...new Set(items.map(item => item.sellerId))];

  const newOrder = {
    id: orderId,
    orderNumber,
    buyerId,
    buyerDetails,
    items,
    sellerIds,
    totalAmount,
    status: "Placed",
    orderDate: new Date().toISOString()
  };

  orders.unshift(newOrder);
  return newOrder;
}
