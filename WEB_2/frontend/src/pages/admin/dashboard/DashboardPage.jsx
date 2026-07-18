import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { getOrderDashboard, getPendingOrderCount, getAllOrders } from "../../../services/orderService";
import { getProducts } from "../../../services/productService";
import { getAllUsers } from "../../../services/authService";
import { getCampaignBanners } from "../../../services/shopConfigService";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

const getOrderStatusBadge = (status) => {
  if (["PENDING_CONFIRMATION", "PENDING_USER_DECISION"].includes(status))
    return { cls: "adm-status--pending", label: "Chờ xử lý" };
  if (["CONFIRMED", "PREPARING"].includes(status))
    return { cls: "adm-status--confirmed", label: "Đang chuẩn bị" };
  if (status === "SHIPPING") return { cls: "adm-status--shipping", label: "Đang giao" };
  if (status === "COMPLETED") return { cls: "adm-status--completed", label: "Hoàn thành" };
  if (["CANCELLED", "REJECTED"].includes(status)) return { cls: "adm-status--cancelled", label: "Đã hủy" };
  return { cls: "adm-status--closed", label: status };
};

function DashboardPage() {
  const [stats, setStats] = useState({ revenueData: [] });
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    newOrders: 0, newUsers: 0, outOfStock: 0, activeBanners: 0, recentOrders: []
  });

  useEffect(() => {
    Promise.allSettled([
      getOrderDashboard(),
      getPendingOrderCount(),
      getAllUsers(),
      getProducts(),
      getAllOrders()
    ]).then(([orderRes, pendingRes, usersRes, prodRes, allOrdersRes]) => {
      if (orderRes.status === "fulfilled") setStats(orderRes.value.data);
      const outOfStockCount = prodRes.status === "fulfilled"
        ? prodRes.value.data.filter(p => !p.active || p.stock <= 0).length : 0;
      const activeBannersCount = getCampaignBanners().length;
      const recent = allOrdersRes.status === "fulfilled"
        ? allOrdersRes.value.data.sort((a, b) => b.id - a.id).slice(0, 8) : [];
      setDashboardData({
        newOrders: pendingRes.status === "fulfilled" ? pendingRes.value.data : 0,
        newUsers: usersRes.status === "fulfilled" ? usersRes.value.data.length : 0,
        outOfStock: outOfStockCount,
        activeBanners: activeBannersCount,
        recentOrders: recent
      });
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const statCards = [
    {
      color: "orange", icon: "fa-receipt", label: "Đơn chờ xử lý", sub: "Cần xác nhận ngay",
      value: loading ? "—" : dashboardData.newOrders, badge: "+15%", badgeCls: "adm-badge--emerald",
      link: "/admin/orders"
    },
    {
      color: "indigo", icon: "fa-users", label: "Tổng người dùng", sub: "Đã đăng ký",
      value: loading ? "—" : dashboardData.newUsers, badge: "+8%", badgeCls: "adm-badge--emerald",
      link: "/admin/users"
    },
    {
      color: "rose", icon: "fa-box-open", label: "Hết hàng", sub: "Cần nhập kho",
      value: loading ? "—" : dashboardData.outOfStock, badge: "Cảnh báo", badgeCls: "adm-badge--rose",
      link: "/admin/products"
    },
    {
      color: "cyan", icon: "fa-image", label: "Banner đang chạy", sub: "Hiển thị trang chủ",
      value: loading ? "—" : dashboardData.activeBanners, badge: "Live", badgeCls: "adm-badge--cyan",
      link: "/admin/banners"
    },
  ];

  return (
    <AdminLayout>
      {/* Page Header */}
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Tổng quan hệ thống</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
          <h1 className="adm-page-title">Bảng điều khiển</h1>
          <div style={{ display: "flex", gap: "10px" }}>
            <Link to="/admin/orders" className="adm-btn adm-btn--primary">
              <i className="fa-solid fa-receipt"></i> Xem đơn hàng
            </Link>
            <Link to="/admin/products" className="adm-btn adm-btn--ghost">
              <i className="fa-solid fa-dumbbell"></i> Sản phẩm
            </Link>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        {statCards.map((card) => (
          <Link key={card.label} to={card.link} className={`adm-stat adm-stat--${card.color}`}>
            <div className="adm-stat-orb" style={{ background: `var(--adm-${card.color})` }}></div>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1rem" }}>
              <div className={`adm-stat-icon adm-stat-icon--${card.color}`}>
                <i className={`fa-solid ${card.icon}`}></i>
              </div>
              <span className={`adm-badge ${card.badgeCls}`}>{card.badge}</span>
            </div>
            <div className="adm-stat-eyebrow">{card.label}</div>
            <div className="adm-stat-value">{card.value}</div>
            <div className="adm-stat-sub" style={{ marginTop: 4 }}>{card.sub}</div>
          </Link>
        ))}
      </div>

      {/* Charts + Table */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>

        {/* Revenue Chart */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <span className="adm-panel-title">
              <i className="fa-solid fa-chart-area adm-text-indigo"></i> Doanh thu
            </span>
            <span className="adm-badge adm-badge--indigo">Theo ngày</span>
          </div>
          <div className="adm-panel-body" style={{ paddingTop: "1rem" }}>
            <div style={{ width: "100%", height: 280 }}>
              {stats.revenueData?.length > 0 ? (
                <ResponsiveContainer>
                  <AreaChart data={stats.revenueData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#818cf8" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#475569", fontSize: 11 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#475569", fontSize: 11 }} dx={-10} />
                    <Tooltip
                      contentStyle={{ borderRadius: "12px", border: "1px solid rgba(129,140,248,0.2)", background: "#0d1117", color: "#e2e8f0", boxShadow: "0 8px 30px rgba(0,0,0,0.6)" }}
                      formatter={(value) => [Number(value).toLocaleString("vi-VN") + "đ", "Doanh thu"]}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#818cf8" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="adm-empty">
                  <i className="fa-solid fa-chart-area"></i>
                  <p>Chưa có dữ liệu doanh thu</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="adm-panel" style={{ overflow: "hidden" }}>
          <div className="adm-panel-head">
            <span className="adm-panel-title">
              <i className="fa-solid fa-clock-rotate-left adm-text-amber"></i> Đơn hàng gần đây
            </span>
            <Link to="/admin/orders" className="adm-btn adm-btn--ghost adm-btn--sm">
              <i className="fa-solid fa-arrow-right"></i> Xem tất cả
            </Link>
          </div>
          <div style={{ overflowX: "auto" }}>
            {dashboardData.recentOrders.length === 0 ? (
              <div className="adm-empty">
                <i className="fa-solid fa-inbox"></i>
                <p>Chưa có đơn hàng nào</p>
              </div>
            ) : (
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Khách hàng</th>
                    <th style={{ textAlign: "right" }}>Tổng tiền</th>
                    <th style={{ textAlign: "right" }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData.recentOrders.map(o => {
                    const st = getOrderStatusBadge(o.status);
                    return (
                      <tr key={o.id}>
                        <td>
                          <span style={{ color: "#818cf8", fontWeight: 700, fontFamily: "monospace" }}>#{o.id}</span>
                        </td>
                        <td style={{ color: "#e2e8f0", fontWeight: 600 }}>{o.user?.userName || "Khách"}</td>
                        <td style={{ textAlign: "right", color: "#fbbf24", fontWeight: 700 }}>
                          {(o.total || 0).toLocaleString()}đ
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span className={`adm-badge ${st.cls}`}>{st.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ marginTop: "1.25rem" }}>
        <div className="adm-panel">
          <div className="adm-panel-head">
            <span className="adm-panel-title">
              <i className="fa-solid fa-bolt adm-text-orange"></i> Thao tác nhanh
            </span>
          </div>
          <div className="adm-panel-body">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "10px" }}>
              {[
                { to: "/admin/products", icon: "fa-plus", label: "Thêm sản phẩm", cls: "adm-btn--primary" },
                { to: "/admin/orders",   icon: "fa-receipt", label: "Quản lý đơn", cls: "adm-btn--indigo" },
                { to: "/admin/vouchers", icon: "fa-ticket", label: "Tạo voucher", cls: "adm-btn--cyan" },
                { to: "/admin/banners",  icon: "fa-images", label: "Quản lý banner", cls: "adm-btn--ghost" },
                { to: "/admin/users",    icon: "fa-users", label: "Người dùng", cls: "adm-btn--ghost" },
                { to: "/admin/support",  icon: "fa-headset", label: "Hỗ trợ KH", cls: "adm-btn--success" },
              ].map(a => (
                <Link key={a.to} to={a.to} className={`adm-btn ${a.cls}`} style={{ justifyContent: "center" }}>
                  <i className={`fa-solid ${a.icon}`}></i> {a.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default DashboardPage;
