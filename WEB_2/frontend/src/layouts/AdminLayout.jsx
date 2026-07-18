import AdminSidebar from "../components/admin/AdminSidebar";
import AdminGlobalSearch from "../components/admin/AdminGlobalSearch";
import AdminSupportChatWidget from "../components/admin/AdminSupportChatWidget";
import { Link } from "react-router-dom";
import "../styles/AdminStyles.css";
import { getSessionRole } from "../utils/authSession";

function AdminLayout({ children }) {
  const role = getSessionRole();
  const canUseSupport = ["SUPER_ADMIN", "ADMIN", "CUSTOMER_CARE"].includes(role);
  return (
    <div className="d-flex admin-layout" style={{ position: "relative", minHeight: "100vh", isolation: "isolate" }}>
      <div style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        backgroundImage: "url('https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1920&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: "blur(12px) brightness(0.25)",
        transform: "scale(1.05)"
      }}></div>
      <AdminSidebar />

      <div style={{ flexGrow: 1, background: "transparent", minWidth: 0, display: "flex", flexDirection: "column", position: "relative", zIndex: 1 }}>
        {/* Top Bar */}
        <header className="adm-topbar">
          <div>
            <div style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: "0.68rem",
              fontWeight: 700,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#ff6b00",
              marginBottom: "3px",
              filter: "drop-shadow(0 0 8px rgba(255,107,0,0.5))"
            }}>
              SPORTZONE ADMIN
            </div>
            <h4 style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 900,
              fontSize: "1.35rem",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#fff",
              margin: 0,
            }}>
              Hệ Thống Quản Trị
            </h4>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <AdminGlobalSearch />
            <Link
              to="/admin/profile"
              style={{
                width: 38, height: 38,
                borderRadius: 10,
                border: "1px solid rgba(255,107,0,0.25)",
                background: "rgba(255,107,0,0.1)",
                color: "#ff6b00",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                textDecoration: "none",
                transition: "all 0.2s",
                filter: "drop-shadow(0 0 8px rgba(255,107,0,0.3))"
              }}
              title="Hồ sơ admin"
            >
              <i className="fa-solid fa-user-shield"></i>
            </Link>
            <span style={{
              background: "rgba(52,211,153,0.1)",
              border: "1px solid rgba(52,211,153,0.25)",
              color: "#34d399",
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 700,
              fontSize: "0.76rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              padding: "6px 14px",
              borderRadius: "20px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              whiteSpace: "nowrap"
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: "50%",
                background: "#34d399",
                boxShadow: "0 0 8px #34d399",
                animation: "adm-pulse 1.5s ease-in-out infinite",
                display: "inline-block"
              }}></span>
              Đã Xác Thực Admin
            </span>
          </div>
        </header>

        <main style={{ padding: "28px", flexGrow: 1 }}>{children}</main>
      </div>

      {canUseSupport && <AdminSupportChatWidget />}
    </div>
  );
}

export default AdminLayout;
