import { Link, useLocation } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { getAllOrders } from "../../services/orderService";
import { getComplaints, getSupportRequests } from "../../services/contentService";
import { badgeText, countNewItems, markSectionSeen } from "../../services/adminNotificationService";
import { showToast } from "../../services/shopConfigService";
import { getSessionRole } from "../../utils/authSession";

const ADMIN_FULL_ROLES = ["SUPER_ADMIN", "ADMIN"];
const STAFF_ROLES = [...ADMIN_FULL_ROLES, "STAFF", "ORDER_STAFF", "CONTENT_STAFF"];
const CUSTOMER_CARE_ROLES = [...ADMIN_FULL_ROLES, "CUSTOMER_CARE"];
const ADMIN_ENTRY_ROLES = [...STAFF_ROLES, "CUSTOMER_CARE"];

const menuItems = [
  { path: "/admin", label: "Dashboard", icon: "fa-chart-pie", color: "#818cf8", roles: ADMIN_ENTRY_ROLES },
  { path: "/admin/products", label: "Sản phẩm", icon: "fa-dumbbell", color: "#fb7185", roles: STAFF_ROLES },
  { path: "/admin/categories", label: "Danh mục", icon: "fa-layer-group", color: "#a78bfa", roles: STAFF_ROLES },
  { path: "/admin/orders", label: "Đơn hàng", icon: "fa-receipt", color: "#fbbf24", section: "orders", roles: STAFF_ROLES },
  { path: "/admin/news", label: "Tin tức", icon: "fa-newspaper", color: "#34d399", roles: STAFF_ROLES },
  { path: "/admin/banners", label: "Banner", icon: "fa-images", color: "#22d3ee", roles: STAFF_ROLES },
  { path: "/admin/complaints", label: "Khiếu nại", icon: "fa-comments", color: "#fb7185", section: "complaints", roles: CUSTOMER_CARE_ROLES },
  { path: "/admin/support", label: "Hỗ trợ", icon: "fa-headset", color: "#06b6d4", section: "support", roles: CUSTOMER_CARE_ROLES },
  { path: "/admin/shipping", label: "Showroom", icon: "fa-truck-fast", color: "#34d399", roles: STAFF_ROLES },
  { path: "/admin/vouchers", label: "Voucher", icon: "fa-ticket", color: "#f472b6", roles: STAFF_ROLES },
  { path: "/admin/users", label: "Người dùng", icon: "fa-users", color: "#818cf8", roles: ADMIN_FULL_ROLES },
  { path: "/admin/profile", label: "Hồ sơ", icon: "fa-user-shield", color: "#ff6b00", roles: ADMIN_ENTRY_ROLES },
];

function AdminSidebar() {
  const location = useLocation();
  const [notificationCounts, setNotificationCounts] = useState({ orders: 0, complaints: 0, support: 0 });
  const [notificationItems, setNotificationItems] = useState({ orders: [], complaints: [], support: [] });
  const previousTotalRef = useRef(0);
  const scrollContainerRef = useRef(null);
  const role = getSessionRole();
  const visibleMenuItems = menuItems.filter((item) => !item.roles || item.roles.includes(role));

  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem("adminSidebarCollapsed") === "true";
  });

  const toggleSidebar = () => {
    setIsCollapsed(prev => {
      const newVal = !prev;
      localStorage.setItem("adminSidebarCollapsed", newVal);
      return newVal;
    });
  };

  const sectionByPath = {
    "/admin/orders": "orders",
    "/admin/complaints": "complaints",
    "/admin/support": "support",
  };

  useEffect(() => {
    let isMounted = true;
    const role = getSessionRole();

    const fetchNotificationCounts = async () => {
      try {
        const promises = [];
        if (ADMIN_FULL_ROLES.includes(role)) {
          promises.push(getAllOrders().catch(() => ({ data: [] })));
          promises.push(getComplaints().catch(() => []));
          promises.push(getSupportRequests().catch(() => []));
        } else if (STAFF_ROLES.includes(role)) {
          promises.push(getAllOrders().catch(() => ({ data: [] })));
          promises.push(Promise.resolve([]));
          promises.push(Promise.resolve([]));
        } else if (CUSTOMER_CARE_ROLES.includes(role)) {
          promises.push(Promise.resolve({ data: [] }));
          promises.push(getComplaints().catch(() => []));
          promises.push(getSupportRequests().catch(() => []));
        } else {
          promises.push(Promise.resolve({ data: [] }));
          promises.push(Promise.resolve([]));
          promises.push(Promise.resolve([]));
        }
        const [ordersRes, complaints, support] = await Promise.all(promises);
        const nextItems = {
          orders: ordersRes.data || [],
          complaints: complaints || [],
          support: support || [],
        };
        const nextCounts = {
          orders: countNewItems("orders", nextItems.orders),
          complaints: countNewItems("complaints", nextItems.complaints),
          support: countNewItems("support", nextItems.support),
        };
        if (isMounted) {
          const total = nextCounts.orders + nextCounts.complaints + nextCounts.support;
          if (total > previousTotalRef.current) showToast("Có thông tin mới trong trang quản trị!", "success");
          previousTotalRef.current = total;
          setNotificationItems(nextItems);
          setNotificationCounts(nextCounts);
        }
      } catch (error) {
        console.error("Lỗi lấy thông báo admin:", error);
      }
    };

    fetchNotificationCounts();
    const intervalId = setInterval(fetchNotificationCounts, 10000);
    window.addEventListener("admin-notifications-updated", fetchNotificationCounts);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
      window.removeEventListener("admin-notifications-updated", fetchNotificationCounts);
    };
  }, []);

  useEffect(() => {
    const section = sectionByPath[location.pathname];
    if (!section || !notificationItems[section]?.length) return;
    markSectionSeen(section, notificationItems[section], false);
    setNotificationCounts((current) => ({ ...current, [section]: 0 }));
  }, [location.pathname, notificationItems.orders, notificationItems.complaints, notificationItems.support]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      const savedScroll = sessionStorage.getItem("adminSidebarScroll");
      if (savedScroll) scrollContainerRef.current.scrollTop = Number(savedScroll);
    }
  }, []);

  const W = isCollapsed ? "76px" : "252px";

  return (
    <div style={{
      width: W,
      minHeight: "100vh",
      background: "linear-gradient(180deg, #08091a 0%, #060818 100%)",
      borderRight: "1px solid rgba(99,102,241,0.08)",
      display: "flex",
      flexDirection: "column",
      position: "sticky",
      top: 0,
      height: "100vh",
      transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
      zIndex: 100,
      overflow: "hidden",
    }}>

      {/* ── Brand Header ── */}
      <div style={{
        padding: isCollapsed ? "20px 10px" : "20px 18px",
        borderBottom: "1px solid rgba(99,102,241,0.08)",
        background: "linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(6,8,24,0) 60%)",
        transition: "padding 0.3s",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: isCollapsed ? "center" : "flex-start", gap: "10px" }}>
          {/* Logo / toggle */}
          <div
            onClick={toggleSidebar}
            title="Thu gọn / Mở rộng"
            style={{
              width: 36, height: 36,
              background: "linear-gradient(135deg, #ff6b00, #ff8c38)",
              borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1rem", color: "#fff",
              flexShrink: 0, cursor: "pointer",
              boxShadow: "0 4px 16px rgba(255,107,0,0.4)",
            }}
          >
            <i className={`fa-solid ${isCollapsed ? "fa-bars" : "fa-bolt"}`}></i>
          </div>

          {!isCollapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontSize: "1.35rem",
                fontWeight: 900,
                color: "#fff",
                lineHeight: 1,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}>
                <span>Sport<span style={{ color: "#ff6b00", filter: "drop-shadow(0 0 6px rgba(255,107,0,0.5))" }}>Zone</span></span>
                <button
                  onClick={toggleSidebar}
                  style={{ background: "transparent", border: "none", color: "#475569", cursor: "pointer", padding: "4px" }}
                >
                  <i className="fa-solid fa-chevron-left" style={{ fontSize: "0.85rem" }}></i>
                </button>
              </div>
              <div style={{
                fontSize: "0.62rem",
                color: "#475569",
                fontFamily: "'Barlow Condensed', sans-serif",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                fontWeight: 700,
                marginTop: 2,
              }}>
                Admin Panel
              </div>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <div style={{
            marginTop: "12px",
            padding: "7px 12px",
            background: "rgba(52,211,153,0.07)",
            borderRadius: "8px",
            border: "1px solid rgba(52,211,153,0.15)",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399", boxShadow: "0 0 8px #34d399", flexShrink: 0 }}></span>
            <p style={{ margin: 0, fontSize: "0.7rem", color: "#64748b", fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700 }}>
              Hệ thống đang hoạt động
            </p>
          </div>
        )}
      </div>

      {/* ── Navigation ── */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => sessionStorage.setItem("adminSidebarScroll", e.target.scrollTop)}
        style={{ flex: 1, padding: "10px 8px", overflowY: "auto", overflowX: "hidden" }}
      >
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "3px" }}>
          {visibleMenuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const badge = item.section ? badgeText(notificationCounts[item.section]) : "";
            return (
              <li key={item.path} title={isCollapsed ? item.label : ""}>
                <Link
                  to={item.path}
                  onClick={() => {
                    if (item.section) {
                      markSectionSeen(item.section, notificationItems[item.section] || []);
                      setNotificationCounts((current) => ({ ...current, [item.section]: 0 }));
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: isCollapsed ? "center" : "flex-start",
                    gap: isCollapsed ? "0" : "12px",
                    padding: isCollapsed ? "12px 0" : "9px 13px",
                    borderRadius: "10px",
                    textDecoration: "none",
                    color: isActive ? "#fff" : "#64748b",
                    background: isActive
                      ? `linear-gradient(135deg, ${item.color}22 0%, ${item.color}08 100%)`
                      : "transparent",
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 700,
                    fontSize: "0.86rem",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    transition: "all 0.2s",
                    border: isActive ? `1px solid ${item.color}44` : "1px solid transparent",
                    position: "relative",
                    boxShadow: isActive ? `0 0 20px ${item.color}15` : "none",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = item.color;
                      e.currentTarget.style.background = `${item.color}0f`;
                      e.currentTarget.style.borderColor = `${item.color}25`;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = "#64748b";
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.borderColor = "transparent";
                    }
                  }}
                >
                  <i
                    className={`fa-solid ${item.icon}`}
                    style={{
                      fontSize: isCollapsed ? "1.05rem" : "0.88rem",
                      width: isCollapsed ? "auto" : "18px",
                      textAlign: "center",
                      color: isActive ? item.color : "inherit",
                      filter: isActive ? `drop-shadow(0 0 6px ${item.color})` : "none",
                      transition: "all 0.2s",
                      flexShrink: 0,
                    }}
                  ></i>
                  {!isCollapsed && <span style={{ whiteSpace: "nowrap", flex: 1 }}>{item.label}</span>}

                  {badge && (
                    <span style={{
                      position: isCollapsed ? "absolute" : "static",
                      top: isCollapsed ? "4px" : "auto",
                      right: isCollapsed ? "8px" : "auto",
                      marginLeft: isCollapsed ? 0 : "auto",
                      background: "#fb7185",
                      color: "#fff",
                      fontSize: badge === "NEW" ? "0.55rem" : "0.62rem",
                      fontWeight: 800,
                      padding: "2px 7px",
                      borderRadius: "20px",
                      minWidth: "20px",
                      textAlign: "center",
                      letterSpacing: badge === "NEW" ? "0.08em" : 0,
                      boxShadow: "0 0 10px rgba(251,113,133,0.5)",
                    }}>
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── Footer ── */}
      <div style={{ padding: "12px 8px", borderTop: "1px solid rgba(99,102,241,0.08)" }}>
        <Link
          to="/"
          title={isCollapsed ? "Về Trang Chủ" : ""}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "9px",
            width: "100%",
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "10px",
            color: "#475569",
            textDecoration: "none",
            fontFamily: "'Barlow Condensed', sans-serif",
            fontWeight: 700,
            fontSize: "0.82rem",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "rgba(255,107,0,0.3)";
            e.currentTarget.style.color = "#ff6b00";
            e.currentTarget.style.background = "rgba(255,107,0,0.07)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)";
            e.currentTarget.style.color = "#475569";
            e.currentTarget.style.background = "rgba(255,255,255,0.03)";
          }}
        >
          <i className="fa-solid fa-house" style={{ fontSize: "0.82rem" }}></i>
          {!isCollapsed && <span style={{ whiteSpace: "nowrap" }}>Về Trang Chủ</span>}
        </Link>
      </div>

      <style>{`
        div[style*="08091a"] *::-webkit-scrollbar { width: 4px; }
        div[style*="08091a"] *::-webkit-scrollbar-track { background: transparent; }
        div[style*="08091a"] *::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
      `}</style>
    </div>
  );
}

export default AdminSidebar;



