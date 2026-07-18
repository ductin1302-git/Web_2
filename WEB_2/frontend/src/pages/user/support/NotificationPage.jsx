import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../../services/authService";
import UserLayout from "../../../layouts/UserLayout";
import "./NotificationPage.css";

const CATEGORIES = [
  { key: "all", label: "Tất cả" },
  { key: "unread", label: "Chưa đọc" },
  { key: "orders", label: "Đơn hàng" },
  { key: "promos", label: "Ưu đãi" },
  { key: "support", label: "Hỗ trợ" },
  { key: "account", label: "Tài khoản" },
];

const TYPE_META = {
  ORDER: { icon: "fa-box", color: "#ff6b00", group: "orders", label: "Đơn hàng" },
  ORDER_ALERT: { icon: "fa-triangle-exclamation", color: "#f59e0b", group: "orders", label: "Cần xử lý" },
  PROMOTION: { icon: "fa-ticket", color: "#a855f7", group: "promos", label: "Ưu đãi" },
  SUPPORT: { icon: "fa-headset", color: "#06b6d4", group: "support", label: "Hỗ trợ" },
  ACCOUNT: { icon: "fa-shield-halved", color: "#10b981", group: "account", label: "Tài khoản" },
  SYSTEM: { icon: "fa-bell", color: "#ff6b00", group: "all", label: "Hệ thống" },
};

function NotificationPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const fetchNotifications = async () => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      const res = await getUserNotifications(userId);
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Lỗi lấy thông báo:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const counts = useMemo(() => {
    const result = { all: notifications.length, unread: unreadCount, orders: 0, promos: 0, support: 0, account: 0 };
    notifications.forEach((n) => {
      const group = getTypeMeta(n).group;
      if (result[group] !== undefined) result[group] += 1;
    });
    return result;
  }, [notifications, unreadCount]);

  const shown = notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.read;
    return getTypeMeta(n).group === filter;
  });

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) return;
    try {
      await markAllNotificationsRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (err) {
      console.error(err);
    }
  };

  const openNotification = async (notification) => {
    if (!notification.read) {
      await handleMarkAsRead(notification.id);
    }
    const link = notification.linkUrl || notification.link;
    if (link) {
      navigate(link);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const diffMins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMins < 1) return "Vừa xong";
    if (diffMins < 60) return `${diffMins} phút trước`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return d.toLocaleDateString("vi-VN");
  };

  return (
    <UserLayout>
      <main className="notif-root">
        <div className="notif-hero">
          <div className="notif-hero-inner">
            <Link to="/profile" className="notif-back" aria-label="Quay lại hồ sơ">
              <i className="fa-solid fa-arrow-left" />
            </Link>
            <div className="notif-hero-text">
              <h1>
                <i className="fa-solid fa-bell" />
                Thông báo
                {unreadCount > 0 && <span className="notif-unread-pill">{unreadCount}</span>}
              </h1>
              <p>Cập nhật đơn hàng, hỗ trợ, bảo mật tài khoản và ưu đãi mới của bạn.</p>
            </div>
          </div>
        </div>

        <section className="notif-section">
          <div className="notif-toolbar">
            <div className="notif-tabs">
              {CATEGORIES.map((category) => (
                <button
                  key={category.key}
                  className={`notif-tab${filter === category.key ? " active" : ""}`}
                  onClick={() => setFilter(category.key)}
                >
                  {category.label} ({counts[category.key] || 0})
                </button>
              ))}
            </div>
            {unreadCount > 0 && (
              <button className="notif-mark-all" onClick={handleMarkAllAsRead}>
                <i className="fa-solid fa-check-double" />
                Đọc tất cả
              </button>
            )}
          </div>

          {loading ? (
            <div className="notif-list">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="notif-skeleton" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <div className="notif-empty">
              <div className="notif-empty-icon">
                <i className="fa-regular fa-bell-slash" />
              </div>
              <h3>Không có thông báo</h3>
              <p>{filter === "unread" ? "Bạn đã đọc tất cả thông báo." : "Khi có cập nhật mới, thông báo sẽ xuất hiện tại đây."}</p>
            </div>
          ) : (
            <div className="notif-list">
              {shown.map((n) => {
                const meta = getTypeMeta(n);
                const link = n.linkUrl || n.link;
                return (
                  <article
                    className={`notif-item${!n.read ? " unread" : ""}${link ? " clickable" : ""}`}
                    key={n.id}
                    style={{ "--type-color": meta.color }}
                    onClick={() => link && openNotification(n)}
                  >
                    {n.imageUrl ? (
                      <img className="notif-thumb" src={n.imageUrl} alt="" />
                    ) : (
                      <div className="notif-icon-wrap">
                        <i className={`fa-solid ${meta.icon}`} />
                      </div>
                    )}
                    <div className="notif-content">
                      <div className="notif-item-header">
                        <div>
                          <span className="notif-type-chip">{meta.label}</span>
                          <h4>{n.title || "Thông báo hệ thống"}</h4>
                        </div>
                        <time>{formatDate(n.createdAt)}</time>
                      </div>
                      <p>{n.message}</p>
                      <div className="notif-actions">
                        {link && (
                          <button className="notif-action" type="button" onClick={(event) => { event.stopPropagation(); openNotification(n); }}>
                            {n.actionText || "Xem chi tiết"}
                            <i className="fa-solid fa-arrow-right" />
                          </button>
                        )}
                        {!n.read && (
                          <button
                            className="notif-read-btn"
                            type="button"
                            onClick={(event) => { event.stopPropagation(); handleMarkAsRead(n.id); }}
                          >
                            <i className="fa-solid fa-check" />
                            Đánh dấu đã đọc
                          </button>
                        )}
                      </div>
                    </div>
                    {!n.read && <span className="notif-dot" />}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </UserLayout>
  );
}

function getTypeMeta(notification) {
  const type = (notification.type || "").toUpperCase();
  if (TYPE_META[type]) return TYPE_META[type];
  const title = (notification.title || "").toLowerCase();
  if (title.includes("voucher") || title.includes("ưu đãi")) return TYPE_META.PROMOTION;
  if (title.includes("hỗ trợ") || title.includes("khiếu nại")) return TYPE_META.SUPPORT;
  if (title.includes("mật khẩu") || title.includes("tài khoản")) return TYPE_META.ACCOUNT;
  if (title.includes("đơn") || title.includes("order")) return TYPE_META.ORDER;
  return TYPE_META.SYSTEM;
}

export default NotificationPage;
