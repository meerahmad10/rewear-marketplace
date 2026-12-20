import React, { createContext, useContext, useState, useEffect } from "react";
import { authService } from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("rewear_token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const storedToken = localStorage.getItem("rewear_token");
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await authService.getMe();
        if (res?.success && res.user) {
          setUser(res.user);
        } else {
          logout();
        }
      } catch (err) {
        console.warn("Session restore failed, logging out:", err.message);
        logout();
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    if (res?.success && res.token && res.user) {
      localStorage.setItem("rewear_token", res.token);
      setToken(res.token);
      setUser(res.user);
      return res;
    }
    throw new Error(res?.message || "Login failed");
  };

  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res?.success && res.token && res.user) {
      localStorage.setItem("rewear_token", res.token);
      setToken(res.token);
      setUser(res.user);
      return res;
    }
    throw new Error(res?.message || "Registration failed");
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem("rewear_token");
      setToken(null);
      setUser(null);
    }
  };

  const isSeller = user?.role === "Seller";
  const isBuyer = user?.role === "Buyer";
  const isAdmin = user?.role === "Admin";
  const isAuthenticated = Boolean(user && token);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated,
        isSeller,
        isBuyer,
        isAdmin,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
