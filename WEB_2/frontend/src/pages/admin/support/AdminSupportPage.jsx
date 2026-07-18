import { useEffect, useMemo, useRef, useState } from "react";
import AdminLayout from "../../../layouts/AdminLayout";
import {
  deleteAdminSupportRequest,
  getSupportMessages,
  getSupportRequests,
  sendAdminSupportMessage,
  updateSupportRequest,
} from "../../../services/contentService";
import { getAllOrders } from "../../../services/orderService";
import { showToast } from "../../../services/shopConfigService";
import useAutoRefresh from "../../../hooks/useAutoRefresh";
import "../../../styles/AdminStyles.css";
import { getSessionRole } from "../../../utils/authSession";

const statusConfig = {
  NEW:            { cls: "adm-status--new",       label: "Mới",             dot: "#22d3ee" },
  CUSTOMER_REPLY: { cls: "adm-badge--amber",      label: "Khách vừa nhắn", dot: "#fbbf24" },
  PROCESSING:     { cls: "adm-badge--indigo",     label: "Đang hỗ trợ",    dot: "#818cf8" },
  RESOLVED:       { cls: "adm-status--resolved",  label: "Đã xử lý",       dot: "#34d399" },
  CLOSED:         { cls: "adm-status--closed",    label: "Đã đóng",         dot: "#64748b" },
};

const priorityConfig = {
  NORMAL: { cls: "adm-badge--muted",   label: "Bình thường" },
  HIGH:   { cls: "adm-badge--amber",   label: "Ưu tiên cao" },
  URGENT: { cls: "adm-badge--rose",    label: "Khẩn cấp" },
};

const PLACEHOLDER = "https://placehold.co/80x80/1a1a2e/818cf8?text=SP";
const money = (v) => Number(v || 0).toLocaleString("vi-VN") + "đ";

const canDeleteTicket = (ticket) => ["RESOLVED", "CLOSED"].includes(ticket?.status);
const normalizeAgent = (value) => String(value || "").trim().toLowerCase();
const isCustomerCare = () => getSessionRole() === "CUSTOMER_CARE";
const currentAgentEmail = () => sessionStorage.getItem("email") || sessionStorage.getItem("username") || "SportZone Support";

const sameBySignature = (left, right, pick) => {
  if (left.length !== right.length) return false;
  return left.every((item, index) => pick(item) === pick(right[index]));
};

function AdminSupportPage() {
  const [items, setItems] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [orderMap, setOrderMap] = useState({});
  const [showInfo, setShowInfo] = useState(true);
  const messagesBoxRef = useRef(null);

  const active = useMemo(
    () => items.find((item) => item.id === activeId) || items[0],
    [items, activeId]
  );

  const load = async (silent = false) => {
    try {
      // getSupportRequests returns an array directly
      const agent = normalizeAgent(currentAgentEmail());
      const data = (await getSupportRequests())
        .filter((ticket) => !isCustomerCare() || !ticket.assignedTo || normalizeAgent(ticket.assignedTo) === agent)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
      setItems((current) => sameBySignature(current, data, (item) => `${item.id}:${item.status}:${item.updatedAt}:${item.assignedTo}:${item.priority}`) ? current : data);
      if (!activeId && data.length) setActiveId(data[0].id);
    } catch {
      if (!silent) showToast("Không tải được yêu cầu hỗ trợ", "error");
    }
  };

  const loadOrders = async () => {
    try {
      const res = await getAllOrders();
      const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
      const map = {};
      list.forEach((order) => {
        const id = order.id || order.orderId;
        if (id) map[String(id)] = order;
      });
      setOrderMap(map);
    } catch {
      // silent - orders are supplementary
    }
  };

  const loadMessages = async (ticketId, silent = false, forceScroll = false) => {
    if (!ticketId) return setMessages([]);
    try {
      const box = messagesBoxRef.current;
      const isNearBottom = forceScroll || (box && (box.scrollHeight - box.scrollTop - box.clientHeight < 120));
      const data = await getSupportMessages(ticketId);
      setMessages((current) => {
        if (sameBySignature(current, data, (item) => `${item.id}:${item.message}:${item.createdAt}`)) return current;
        if (isNearBottom) requestAnimationFrame(() => { if (messagesBoxRef.current) messagesBoxRef.current.scrollTop = messagesBoxRef.current.scrollHeight; });
        return data;
      });
    } catch {
      if (!silent) showToast("Không tải được tin nhắn", "error");
    }
  };

  useEffect(() => { load(); loadOrders(); }, []);
  useEffect(() => { loadMessages(active?.id, false, true); }, [active?.id]);
  useAutoRefresh(() => { load(true); if (active?.id) loadMessages(active.id, true, false); }, { intervalMs: 3000, enabled: true });

  const update = async (id, changes) => {
    try {
      await updateSupportRequest(id, changes);
      await load();
      showToast("Đã cập nhật ticket");
    } catch {
      showToast("Không cập nhật được ticket", "error");
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();
    if (!active || !reply.trim()) return;
    const previousReply = reply;
    setReply("");
    try {
      const agent = currentAgentEmail();
      await sendAdminSupportMessage(active.id, { message: previousReply, senderName: agent, senderEmail: agent });
      await Promise.all([loadMessages(active.id, false, true), load()]);
      showToast("Đã gửi phản hồi");
    } catch {
      setReply(previousReply);
      showToast("Không gửi được phản hồi", "error");
    }
  };

  const deleteTicket = async () => {
    if (!active || !canDeleteTicket(active)) return;
    if (!window.confirm("Xóa đoạn chat hỗ trợ này? Ticket sẽ biến mất ở cả trang admin và người dùng.")) return;
    try {
      await deleteAdminSupportRequest(active.id);
      setMessages([]);
      setActiveId(null);
      await load(true);
      showToast("Đã xóa đoạn chat hỗ trợ");
    } catch (error) {
      showToast(error.response?.data?.message || "Không xóa được đoạn chat hỗ trợ", "error");
    }
  };

  // Lookup linked order from active ticket
  const linkedOrder = active?.orderId ? orderMap[String(active.orderId)] : null;
  const orderItems = linkedOrder
    ? (linkedOrder.items || linkedOrder.orderItems || linkedOrder.orderDetails || [])
    : [];

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Chăm sóc khách hàng</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Trung tâm hỗ trợ</h1>
            <p className="adm-page-subtitle">Quản lý hội thoại khách hàng và phản hồi trực tiếp như inbox.</p>
          </div>
          <span className="adm-badge adm-badge--cyan">
            <i className="fa-solid fa-headset"></i> {items.length} ticket
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: "1.25rem", height: "calc(100vh - 200px)", minHeight: 500 }}>

        {/* Ticket List */}
        <div className="adm-panel" style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div className="adm-panel-head">
            <span className="adm-panel-title"><i className="fa-solid fa-inbox adm-text-cyan"></i> Inbox</span>
            <span className="adm-badge adm-badge--cyan">{items.length}</span>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
            {items.length === 0 ? (
              <div className="adm-empty"><i className="fa-solid fa-inbox"></i><p>Chưa có ticket hỗ trợ.</p></div>
            ) : items.map((item) => {
              const sc = statusConfig[item.status] || statusConfig.NEW;
              const pc = priorityConfig[item.priority || "NORMAL"];
              const isActive = active?.id === item.id;
              const ticketOrder = item.orderId ? orderMap[String(item.orderId)] : null;
              const firstItem = ticketOrder ? (ticketOrder.items || ticketOrder.orderItems || ticketOrder.orderDetails || [])[0] : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  style={{
                    width: "100%", textAlign: "left", background: isActive ? "rgba(34,211,238,0.08)" : "transparent",
                    border: isActive ? "1px solid rgba(34,211,238,0.25)" : "1px solid transparent",
                    borderRadius: 10, padding: "12px 14px", cursor: "pointer",
                    marginBottom: 4, transition: "all 0.2s", color: "#e2e8f0",
                  }}
                  onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                  onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
                >
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    {firstItem && (
                      <img
                        src={firstItem.imageUrl || firstItem.productImageUrl || PLACEHOLDER}
                        alt=""
                        style={{ width: 38, height: 38, borderRadius: 6, objectFit: "cover", flexShrink: 0, border: "1px solid rgba(255,255,255,0.1)" }}
                        onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.88rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {item.name || "Khách hàng"}
                        </div>
                        <span className={`adm-badge ${sc.cls}`} style={{ fontSize: "0.6rem", flexShrink: 0 }}>
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: sc.dot, display: "inline-block", marginRight: 3 }}></span>
                          {sc.label}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 2 }}>
                        {firstItem ? (firstItem.productName || firstItem.name || "Sản phẩm") : item.topic}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "#475569", marginTop: 3 }}>
                        {item.orderId && <span style={{ color: "#818cf8" }}>Đơn #{item.orderId} · </span>}
                        {item.ticketCode}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat Panel */}
        <div className="adm-panel" style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {active ? (
            <>
              {/* Chat Header */}
              <div className="adm-panel-head" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                    <span className="adm-badge adm-badge--muted" style={{ fontFamily: "monospace" }}>{active.ticketCode}</span>
                    <span className={`adm-badge ${(statusConfig[active.status] || statusConfig.NEW).cls}`}>
                      {(statusConfig[active.status] || statusConfig.NEW).label}
                    </span>
                    <span className={`adm-badge ${(priorityConfig[active.priority || "NORMAL"]).cls}`}>
                      {priorityConfig[active.priority || "NORMAL"].label}
                    </span>
                    {active.orderId && (
                      <span className="adm-badge adm-badge--indigo">
                        <i className="fa-solid fa-bag-shopping"></i> Đơn #{active.orderId}
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, color: "#fff", fontSize: "1rem" }}>{active.name || "Khách hàng"} · {active.topic}</div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: 2 }}>
                    {active.email || "Chưa có email"}
                    {active.dueAt ? ` · Hạn ${new Date(active.dueAt).toLocaleString("vi-VN")}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    className={`adm-btn adm-btn--sm ${showInfo ? "adm-btn--indigo" : "adm-btn--ghost"}`}
                    onClick={() => setShowInfo(!showInfo)}
                    title="Thông tin đơn hàng"
                  >
                    <i className="fa-solid fa-circle-info"></i>
                  </button>
                  <select
                    className="adm-select"
                    style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                    value={active.priority || "NORMAL"}
                    onChange={(e) => update(active.id, { priority: e.target.value })}
                  >
                    <option value="NORMAL">Bình thường</option>
                    <option value="HIGH">Ưu tiên cao</option>
                    <option value="URGENT">Khẩn cấp</option>
                  </select>
                  <select
                    className="adm-select"
                    style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                    value={active.status || "NEW"}
                    onChange={(e) => update(active.id, { status: e.target.value })}
                  >
                    <option value="NEW">Mới</option>
                    <option value="CUSTOMER_REPLY">Khách vừa nhắn</option>
                    <option value="PROCESSING">Đang hỗ trợ</option>
                    <option value="RESOLVED">Đã xử lý</option>
                    <option value="CLOSED">Đã đóng</option>
                  </select>
                  <button
                    className="adm-btn adm-btn--success adm-btn--sm"
                    onClick={() => update(active.id, { status: "RESOLVED", resolution: "Đã hỗ trợ khách hàng", assignedTo: active.assignedTo || currentAgentEmail() })}
                  >
                    <i className="fa-solid fa-check"></i> Hoàn tất
                  </button>
                  {canDeleteTicket(active) && (
                    <button
                      className="adm-btn adm-btn--danger adm-btn--sm"
                      onClick={deleteTicket}
                    >
                      <i className="fa-solid fa-trash"></i> Xóa chat
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
                {/* Chat + Reply */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

                  {/* Assigned To */}
                  <div style={{ padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.05)", display: "flex", alignItems: "center", gap: 10 }}>
                    <i className="fa-solid fa-user-tie" style={{ color: "#818cf8", fontSize: "0.85rem" }}></i>
                    <input
                      className="adm-input"
                      style={{ maxWidth: 260, padding: "5px 10px", fontSize: "0.82rem" }}
                      placeholder="Nhân viên phụ trách..."
                      key={`${active.id}-${active.assignedTo || ""}`}
                      defaultValue={active.assignedTo || (isCustomerCare() ? currentAgentEmail() : "")}
                      disabled={isCustomerCare()}
                      onBlur={(e) => update(active.id, { assignedTo: e.target.value, status: "PROCESSING" })}
                    />
                  </div>

                  {/* Messages */}
                  <div
                    ref={messagesBoxRef}
                    style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 10 }}
                  >
                    {/* First message (description) */}
                    {active.message && (
                      <div style={{ display: "flex", justifyContent: "flex-start" }}>
                        <div style={{
                          maxWidth: "75%",
                          background: "rgba(34,211,238,0.06)",
                          border: "1px solid rgba(34,211,238,0.15)",
                          borderRadius: "14px 14px 14px 2px",
                          padding: "12px 16px",
                        }}>
                          <div style={{ fontSize: "0.7rem", color: "#22d3ee", marginBottom: 5, fontWeight: 700 }}>
                            {active.name || "Khách hàng"} · Yêu cầu ban đầu
                          </div>
                          <p style={{ margin: 0, fontSize: "0.9rem", color: "#e2e8f0", lineHeight: 1.5 }}>{active.message}</p>
                        </div>
                      </div>
                    )}

                    {messages.map((msg) => {
                      const isSystem = msg.senderName === "Hệ thống";
                      const isAdmin = msg.senderType === "ADMIN" && !isSystem;
                      
                      if (isSystem) {
                        return (
                          <div key={msg.id} style={{ display: "flex", justifyContent: "center", margin: "4px 0" }}>
                            <div style={{ background: "rgba(255, 255, 255, 0.05)", color: "#a8a8a8", fontSize: "0.85rem", padding: "6px 16px", borderRadius: "999px", textAlign: "center" }}>
                              {msg.message}
                              {msg.createdAt && <time style={{ display: "inline-block", marginLeft: 8, opacity: 0.5 }}>{new Date(msg.createdAt).toLocaleTimeString("vi-VN", {hour: '2-digit', minute:'2-digit'})}</time>}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={msg.id} style={{ display: "flex", justifyContent: isAdmin ? "flex-end" : "flex-start" }}>
                          <div style={{
                            maxWidth: "70%",
                            background: isAdmin ? "linear-gradient(135deg, #FF6B00, #d94f00)" : "rgba(255,255,255,0.05)",
                            border: isAdmin ? "none" : "1px solid rgba(255,255,255,0.07)",
                            borderRadius: isAdmin ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                            padding: "10px 14px",
                            boxShadow: isAdmin ? "0 4px 12px rgba(255, 107, 0, 0.2)" : "none",
                            color: isAdmin ? "#fff" : "#e2e8f0"
                          }}>
                            <div style={{ fontSize: "0.7rem", color: isAdmin ? "rgba(255,255,255,0.8)" : "#64748b", marginBottom: 5, fontWeight: 700 }}>
                              {msg.senderName || (isAdmin ? "SportZone Support" : active.name)}
                            </div>
                            <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.5 }}>{msg.message}</p>
                            <time style={{ fontSize: "0.68rem", color: isAdmin ? "rgba(255,255,255,0.6)" : "#475569", display: "block", marginTop: 6, textAlign: isAdmin ? "right" : "left" }}>
                              {msg.createdAt ? new Date(msg.createdAt).toLocaleString("vi-VN") : ""}
                            </time>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reply Form */}
                  <form
                    onSubmit={sendReply}
                    style={{ padding: "14px 16px", borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: 10 }}
                  >
                    <input
                      className="adm-input"
                      style={{ flex: 1 }}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder="Nhập phản hồi cho khách..."
                    />
                    <button type="submit" className="adm-btn adm-btn--primary" disabled={!reply.trim()}>
                      <i className="fa-solid fa-paper-plane"></i> Gửi
                    </button>
                  </form>
                </div>

                {/* Info Sidebar */}
                {showInfo && (
                  <div style={{
                    width: 300,
                    borderLeft: "1px solid rgba(255,255,255,0.06)",
                    overflowY: "auto",
                    padding: "16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    flexShrink: 0,
                  }}>
                    {/* Customer Info */}
                    <section>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                        <i className="fa-solid fa-user" style={{ marginRight: 6, color: "#818cf8" }}></i>Khách hàng
                      </div>
                      <InfoRow icon="fa-user" label="Tên" value={active.name || "—"} />
                      <InfoRow icon="fa-envelope" label="Email" value={active.email || "—"} />
                      <InfoRow icon="fa-tag" label="Chủ đề" value={active.topic || "—"} />
                      <InfoRow icon="fa-clock" label="Tạo lúc" value={active.createdAt ? new Date(active.createdAt).toLocaleString("vi-VN") : "—"} />
                    </section>

                    {active.productName && (
                      <section>
                        <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                          <i className="fa-solid fa-box-open" style={{ marginRight: 6, color: "#34d399" }}></i>Sản phẩm khách chọn
                        </div>
                        <div style={{
                          display: "flex",
                          gap: 10,
                          padding: "10px",
                          background: "rgba(255,107,0,0.07)",
                          border: "1px solid rgba(255,107,0,0.18)",
                          borderRadius: 10,
                        }}>
                          <img
                            src={active.productImageUrl || PLACEHOLDER}
                            alt={active.productName}
                            style={{ width: 64, height: 64, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: "1px solid rgba(255,255,255,0.1)" }}
                            onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, color: "#fff", fontSize: "0.88rem", lineHeight: 1.3 }}>{active.productName}</div>
                            <div style={{ color: "#94a3b8", fontSize: "0.76rem", marginTop: 4 }}>{active.orderCode || `Đơn #${active.orderId}`}</div>
                            {active.productSize && <div style={{ color: "#94a3b8", fontSize: "0.76rem" }}>Size: {active.productSize}</div>}
                            {active.productSku && <div style={{ color: "#64748b", fontSize: "0.72rem" }}>SKU: {active.productSku}</div>}
                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                              <span style={{ color: "#64748b", fontSize: "0.75rem" }}>x{active.productQuantity || 1}</span>
                              <span style={{ color: "#f59e0b", fontWeight: 800, fontSize: "0.82rem" }}>{money(active.productPrice)}</span>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}

                    {/* Order Info */}
                    {linkedOrder ? (
                      <section>
                        <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                          <i className="fa-solid fa-bag-shopping" style={{ marginRight: 6, color: "#f59e0b" }}></i>Đơn hàng #{active.orderId}
                        </div>
                        <InfoRow icon="fa-circle-dot" label="Trạng thái" value={linkedOrder.status || "—"} accent />
                        <InfoRow icon="fa-money-bill" label="Tổng tiền" value={money(linkedOrder.totalAmount)} />
                        <InfoRow icon="fa-credit-card" label="Thanh toán" value={linkedOrder.paymentMethod || "—"} />
                        <InfoRow icon="fa-location-dot" label="Địa chỉ" value={linkedOrder.shippingAddress || linkedOrder.address || "—"} />

                        {/* Order Items */}
                        {orderItems.length > 0 && (
                          <div style={{ marginTop: 14 }}>
                            <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                              <i className="fa-solid fa-box" style={{ marginRight: 6, color: "#34d399" }}></i>Mặt hàng trong đơn
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                              {orderItems.map((item, index) => {
                                const imgSrc = item.imageUrl || item.productImageUrl || item.product?.imageUrl || PLACEHOLDER;
                                const name = item.productName || item.name || item.product?.name || "Sản phẩm";
                                const qty = item.quantity || 1;
                                const price = item.unitPrice || item.price || item.product?.price || 0;
                                const size = item.size || item.variant || "";
                                const sku = item.sku || "";
                                return (
                                  <div key={index} style={{
                                    display: "flex",
                                    gap: 10,
                                    padding: "10px",
                                    background: "rgba(255,255,255,0.03)",
                                    border: "1px solid rgba(255,255,255,0.06)",
                                    borderRadius: 10,
                                  }}>
                                    <img
                                      src={imgSrc}
                                      alt={name}
                                      style={{ width: 60, height: 60, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: "1px solid rgba(255,255,255,0.1)" }}
                                      onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
                                    />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#e2e8f0", marginBottom: 4, lineHeight: 1.3 }}>{name}</div>
                                      {size && <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Size: {size}</div>}
                                      {sku && <div style={{ fontSize: "0.72rem", color: "#475569" }}>SKU: {sku}</div>}
                                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                                        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>x{qty}</span>
                                        <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#f59e0b" }}>{money(price * qty)}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </section>
                    ) : active.orderId ? (
                      <section>
                        <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                          <i className="fa-solid fa-bag-shopping" style={{ marginRight: 6, color: "#f59e0b" }}></i>Đơn hàng #{active.orderId}
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "#64748b" }}>Đang tải thông tin đơn hàng...</div>
                      </section>
                    ) : (
                      <section>
                        <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                          <i className="fa-solid fa-bag-shopping" style={{ marginRight: 6, color: "#475569" }}></i>Đơn hàng
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "#475569" }}>Ticket này không liên kết với đơn hàng cụ thể.</div>
                      </section>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="adm-empty" style={{ height: "100%" }}>
              <i className="fa-solid fa-comments"></i>
              <p>Chọn một ticket để xem chi tiết.</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

function InfoRow({ icon, label, value, accent = false }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
      <i className={`fa-solid ${icon}`} style={{ color: "#475569", fontSize: "0.75rem", marginTop: 3, flexShrink: 0 }}></i>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "0.68rem", color: "#475569", marginBottom: 1 }}>{label}</div>
        <div style={{ fontSize: "0.82rem", color: accent ? "#f59e0b" : "#cbd5e1", fontWeight: accent ? 700 : 500, wordBreak: "break-word" }}>{value}</div>
      </div>
    </div>
  );
}

export default AdminSupportPage;
