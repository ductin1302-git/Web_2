import axios from "axios";
import { clearAuthSession, getToken, isTokenExpired } from "../utils/authSession";

const axiosClient = axios.create({
  baseURL: "http://localhost:8900",
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    if (isTokenExpired(token)) {
      clearAuthSession();
      return Promise.reject(new Error("AUTH_TOKEN_EXPIRED"));
    }
    config.headers.Authorization = `Bearer ${token}`;
  }

  const userId = sessionStorage.getItem("userId");
  let cartId = userId ? `user-${userId}` : sessionStorage.getItem("cartId");
  if (!cartId) cartId = `guest-${Math.floor(Math.random() * 1000000) + 1}`;
  sessionStorage.setItem("cartId", cartId);
  config.headers["Cart-Id"] = cartId;

  return config;
}, (error) => {
  return Promise.reject(error);
});

axiosClient.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    clearAuthSession();
    if (window.location.pathname !== "/login") {
      window.location.replace("/login?expired=1");
    }
  }
  return Promise.reject(error);
});

export default axiosClient;
