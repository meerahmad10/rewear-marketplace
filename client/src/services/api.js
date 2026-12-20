// Central API helper with secure cookie (credentials: include) & Bearer fallback

const BASE_URL = import.meta.env.VITE_API_URL || "";

export async function apiRequest(endpoint, { method = "GET", body = null, headers = {} } = {}) {
  const token = localStorage.getItem("rewear_token");

  const config = {
    method,
    // Send cookies (httpOnly secure session cookie) across origins
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  };

  // Bearer token fallback for authorization
  if (token) {
    config.headers["Authorization"] = `Bearer ${token}`;
  }

  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMessage = data?.message || `Request failed with status ${response.status}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.details = data?.errors;
      throw error;
    }

    return data;
  } catch (err) {
    if (!err.status) {
      // Network or offline error
      err.message = err.message || "Unable to reach server. Please check your backend connection.";
    }
    throw err;
  }
}
