const AUTH_KEYS = ["token", "role", "userId", "email", "username", "fullName", "cartId"];

export const getToken = () => sessionStorage.getItem("token") || "";

export const normalizeRole = (role) => {
  if (!role) return "";
  const upper = String(role).toUpperCase();
  return upper.startsWith("ROLE_") ? upper.slice(5) : upper;
};

export const clearAuthSession = () => {
  AUTH_KEYS.forEach((key) => sessionStorage.removeItem(key));
  window.dispatchEvent(new Event("cart-updated"));
  window.dispatchEvent(new Event("auth-session-cleared"));
};

export const parseJwtPayload = (token = getToken()) => {
  if (!token || token.split(".").length < 2) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((char) => `%${(`00${char.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

export const isTokenExpired = (token = getToken()) => {
  const payload = parseJwtPayload(token);
  if (!payload?.exp) return true;
  return payload.exp * 1000 <= Date.now();
};

export const hasValidToken = () => {
  const token = getToken();
  return Boolean(token) && !isTokenExpired(token);
};

export const getSessionRole = () => {
  const storedRole = sessionStorage.getItem("role");
  const tokenRole = parseJwtPayload()?.role;
  return normalizeRole(storedRole || tokenRole);
};
