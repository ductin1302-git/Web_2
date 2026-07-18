import { Navigate } from "react-router-dom";
import { clearAuthSession, getSessionRole, hasValidToken } from "../../utils/authSession";

const ADMIN_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "STAFF",
  "CUSTOMER_CARE",
  "ORDER_STAFF",
  "CONTENT_STAFF",
]);

const normalizeAllowedRoles = (roles = []) => new Set(
  roles.map((role) => String(role || "").toUpperCase().replace(/^ROLE_/, ""))
);

function ProtectedRoute({ children, adminOnly = false, allowedRoles = null }) {
  if (!hasValidToken()) {
    clearAuthSession();
    return <Navigate to="/login" replace />;
  }

  const role = getSessionRole();
  const allowed = allowedRoles ? normalizeAllowedRoles(allowedRoles) : null;
  const canAccess = allowed ? allowed.has(role) : (!adminOnly || ADMIN_ROLES.has(role));

  if (!canAccess) {
    alert("Bạn không có quyền truy cập trang này!");
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
