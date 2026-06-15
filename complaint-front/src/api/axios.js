import axios from "axios";

// Use an environment variable outside local development.
const api = axios.create({
  baseURL: "http://localhost:5001/api",
});

// Attach the appropriate token for each request.
api.interceptors.request.use((config) => {
  const url = config.url || "";

  if (url.startsWith("/admin/")) {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } else {
    const token = localStorage.getItem("userToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || "";

      // Skip redirects for authentication requests.
      const isAuthEndpoint = url.includes("/auth/");

      if (url.startsWith("/admin/")) {
        // Clear agent session on authentication failure.
        localStorage.removeItem("token");
        localStorage.removeItem("agent");
        window.location.href = "/admin";
      } else if (!isAuthEndpoint) {
        // Clear user session on authentication failure.
        localStorage.removeItem("userToken");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }

    // Preserve error handling in calling code.
    return Promise.reject(error);
  },
);

export default api;
