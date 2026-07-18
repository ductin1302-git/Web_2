import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  createSupportRequest,
  deleteUserSupportRequest,
  getSupportMessages,
  getUserSupportRequests,
  sendSupportMessage,
} from "../../services/contentService";
import { getOrdersByUser } from "../../services/orderService";
import { showToast } from "../../services/shopConfigService";
import useAutoRefresh from "../../hooks/useAutoRefresh";
import useDraggable from "../../hooks/useDraggable";

const PLACEHOLDER = "https://placehold.co/90x90/171717/ff6b00?text=SZ";

const statusText = {
  NEW: "Mới",
  CUSTOMER_REPLY: "Đang chờ hỗ trợ",
  PROCESSING: "Đang xử lý",
  RESOLVED: "Đã xử lý",
  CLOSED: "Đã đóng",
};

const sameBySignature = (left, right, pick) => {
  if (left.length !== right.length) return false;
  return left.every((item, index) => pick(item) === pick(right[index]));
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
const orderCode = (order) => order?.orderCode || `#${order?.id}`;
const orderItems = (order) => order?.items || order?.orderItems || order?.orderDetails || [];
const itemName = (item) => item?.productNameSnapshot || item?.productName || item?.name || item?.product?.productName || item?.product?.name || "Sản phẩm";
const itemImage = (item) => item?.productImageUrl || item?.imageUrl || item?.product?.imageUrl || item?.product?.imageUrls?.[0] || PLACEHOLDER;
const itemProductId = (item) => item?.sourceProductId || item?.productId || item?.product?.id || null;
const itemPrice = (item) => item?.unitPrice || item?.price || item?.product?.price || 0;
const canDeleteTicket = (ticket) => ["RESOLVED", "CLOSED"].includes(ticket?.status);

function SupportChatWidget() {
  const userId = sessionStorage.getItem("userId");
  const defaultName = sessionStorage.getItem("fullName") || sessionStorage.getItem("username") || "";
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [recentOrders, setRecentOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [selectedContext, setSelectedContext] = useState(null);
  const [form, setForm] = useState({
    name: defaultName,
    email: sessionStorage.getItem("email") || "",
    topic: "Đơn hàng",
    message: "",
  });
  const messagesBoxRef = useRef(null);
  const { position, handlers, hasDragged, onPointerDown } = useDraggable();

  const activeTicket = useMemo(
    () => tickets.find((item) => item.id === activeId) || tickets[0],
    [tickets, activeId]
  );

  const loadTickets = async (selectLatest = false, silent = false) => {
    if (!userId) return;
    try {
      const data = (await getUserSupportRequests(userId)).sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
      setTickets((current) => sameBySignature(current, data, (item) => `${item.id}:${item.status}:${item.updatedAt}:${item.priority}:${item.productName}`) ? current : data);
      if (selectLatest || (!activeId && data.length)) setActiveId(data[0].id);
    } catch {
      if (!silent) showToast("Không tải được chat hỗ trợ", "error");
    }
  };

  const loadRecentOrders = async () => {
    if (!userId) return;
    try {
      const response = await getOrdersByUser(userId);
      const orders = Array.isArray(response.data) ? response.data : response.data?.content || [];
      const sorted = orders
        .sort((a, b) => new Date(b.createdAt || b.orderedDate || 0) - new Date(a.createdAt || a.orderedDate || 0))
        .slice(0, 5);
      setRecentOrders(sorted);
      if (!expandedOrderId && sorted[0]) setExpandedOrderId(sorted[0].id);
    } catch {
      setRecentOrders([]);
    }
  };

  const loadMessages = async (ticketId, silent = false, forceScroll = false) => {
    if (!ticketId) return setMessages([]);
    try {
      const box = messagesBoxRef.current;
      const isNearBottom = forceScroll || (box && box.scrollHeight - box.scrollTop - box.clientHeight < 120);
      const data = await getSupportMessages(ticketId);
      setMessages((current) => {
        if (sameBySignature(current, data, (item) => `${item.id}:${item.message}:${item.createdAt}`)) return current;
        if (isNearBottom) {
          requestAnimationFrame(() => {
            if (messagesBoxRef.current) messagesBoxRef.current.scrollTop = messagesBoxRef.current.scrollHeight;
          });
        }
        return data;
      });
    } catch {
      if (!silent) showToast("Không tải được tin nhắn", "error");
    }
  };

  useEffect(() => {
    const openWidget = () => setOpen(true);
    window.addEventListener("support-chat-open", openWidget);
    return () => window.removeEventListener("support-chat-open", openWidget);
  }, []);

  useEffect(() => {
    if (open) {
      loadTickets(false, true);
      loadRecentOrders();
    }
  }, [open, userId]);

  useEffect(() => {
    if (open && activeTicket?.id) loadMessages(activeTicket.id, true, true);
  }, [open, activeTicket?.id]);

  useAutoRefresh(() => {
    if (!open || !userId) return;
    loadTickets(false, true);
    if (activeTicket?.id) loadMessages(activeTicket.id, true, false);
  }, { intervalMs: 3000, enabled: open && Boolean(userId) });

  const selectProductContext = (order, item) => {
    const code = orderCode(order);
    const name = itemName(item);
    const size = item.size ? `Size: ${item.size}` : "";
    const sku = item.sku ? `SKU: ${item.sku}` : "";
    const suffix = [size, sku].filter(Boolean).join(" · ");
    const message = `Tôi cần hỗ trợ đơn ${code}, sản phẩm "${name}"${suffix ? ` (${suffix})` : ""}. Vấn đề của tôi là: `;
    setSelectedContext({ order, item });
    setForm((current) => ({
      ...current,
      topic: "Đơn hàng",
      message,
    }));
  };

  const createThread = async (event) => {
    event.preventDefault();
    if (!userId) return;
    if (!form.name.trim() || !form.email.trim() || form.message.trim().length < 5) {
      return showToast("Vui lòng nhập đủ thông tin hỗ trợ", "error");
    }
    const context = selectedContext;
    const payload = {
      ...form,
      userId,
      orderId: context?.order?.id || null,
      orderCode: context?.order ? orderCode(context.order) : "",
      itemId: context?.item?.id || null,
      productId: context?.item ? itemProductId(context.item) : null,
      productName: context?.item ? itemName(context.item) : "",
      productImageUrl: context?.item ? itemImage(context.item) : "",
      productSize: context?.item?.size || "",
      productSku: context?.item?.sku || "",
      productQuantity: context?.item?.quantity || null,
      productPrice: context?.item ? itemPrice(context.item) : null,
    };
    try {
      const response = await createSupportRequest(payload);
      setForm({ ...form, message: "" });
      setSelectedContext(null);
      setCreating(false);
      await loadTickets(true);
      setActiveId(response.data.id);
      showToast("Đã tạo cuộc trò chuyện hỗ trợ");
    } catch {
      showToast("Không tạo được cuộc trò chuyện", "error");
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();
    if (!activeTicket || !reply.trim()) return;
    const previousReply = reply;
    setReply("");
    try {
      await sendSupportMessage(activeTicket.id, { message: previousReply, senderName: form.name || activeTicket.name || "Khách hàng" });
      await Promise.all([loadMessages(activeTicket.id, true, true), loadTickets(false, true)]);
    } catch {
      setReply(previousReply);
      showToast("Không gửi được tin nhắn", "error");
    }
  };

  const deleteTicket = async () => {
    if (!activeTicket || !userId || !canDeleteTicket(activeTicket)) return;
    if (!window.confirm("Xóa đoạn chat hỗ trợ này? Chat đã xóa sẽ biến mất ở cả phía bạn và admin.")) return;
    try {
      await deleteUserSupportRequest(userId, activeTicket.id);
      setMessages([]);
      setActiveId(null);
      await loadTickets(true, true);
      showToast("Đã xóa đoạn chat hỗ trợ");
    } catch (error) {
      showToast(error.response?.data?.message || "Không xóa được đoạn chat hỗ trợ", "error");
    }
  };

  return createPortal(
    <div
      className="support-widget"
      style={{ marginRight: -position.x, marginBottom: -position.y, touchAction: "none" }}
      onPointerDown={(e) => onPointerDown(e, ".support-widget-launcher, .support-widget-header")}
      {...handlers}
    >
      {!open && (
        <button
          type="button"
          className="support-widget-launcher"
          onClick={() => { if (!hasDragged.current) setOpen(true); }}
          aria-label="Mở chat hỗ trợ"
        >
          <i className="fa-solid fa-comments" />
          {tickets.some((ticket) => ticket.status === "PROCESSING") && <span />}
        </button>
      )}

      {open && (
        <section className="support-widget-panel">
          <header className="support-widget-header" style={{ cursor: "grab" }}>
            <div>
              <strong>Hỗ trợ SportZone</strong>
              <small>{userId ? "Chọn đơn/sản phẩm để được hỗ trợ nhanh hơn" : "Đăng nhập để bắt đầu chat"}</small>
            </div>
            <div>
              {userId && <button type="button" onClick={() => setCreating((value) => !value)} title="Tạo cuộc trò chuyện"><i className="fa-solid fa-plus" /></button>}
              <button type="button" onClick={() => setOpen(false)} title="Thu nhỏ"><i className="fa-solid fa-minus" /></button>
            </div>
          </header>

          {!userId ? (
            <div className="support-widget-login">
              <i className="fa-solid fa-lock" />
              <b>Đăng nhập để chat với hỗ trợ</b>
              <p>Tin nhắn sẽ được lưu theo tài khoản của bạn.</p>
              <Link to="/login" onClick={() => setOpen(false)}>Đăng nhập</Link>
            </div>
          ) : (
            <>
              <div className="support-widget-threads">
                {tickets.map((ticket) => (
                  <button type="button" className={activeTicket?.id === ticket.id ? "active" : ""} key={ticket.id} onClick={() => { setCreating(false); setActiveId(ticket.id); }}>
                    <span>{ticket.productName || ticket.topic}</span>
                    <small>{statusText[ticket.status] || ticket.status}</small>
                  </button>
                ))}
                <button type="button" className={creating ? "active new" : "new"} onClick={() => setCreating(true)}>
                  <span>Mới</span>
                  <small>Tạo ticket</small>
                </button>
              </div>

              {creating || !activeTicket ? (
                <form className="support-widget-form" onSubmit={createThread}>
                  {recentOrders.length > 0 && (
                    <div className="support-order-picker">
                      <div className="support-picker-title">
                        <span><i className="fa-solid fa-bag-shopping" /> Đơn hàng gần đây</span>
                        <small>Bấm sản phẩm cần hỗ trợ</small>
                      </div>
                      {recentOrders.map((order) => (
                        <div className="support-order-group" key={order.id}>
                          <button type="button" className="support-order-head" onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}>
                            <span>
                              <b>{orderCode(order)}</b>
                              <small>{new Date(order.createdAt || order.orderedDate).toLocaleDateString("vi-VN")} · {statusText[order.status] || order.status}</small>
                            </span>
                            <strong>{money(order.total || order.totalAmount)}</strong>
                          </button>
                          {expandedOrderId === order.id && (
                            <div className="support-product-list">
                              {orderItems(order).map((item, index) => {
                                const selected = selectedContext?.order?.id === order.id && selectedContext?.item?.id === item.id;
                                return (
                                  <button
                                    type="button"
                                    className={`support-product-card${selected ? " selected" : ""}`}
                                    key={item.id || index}
                                    onClick={() => selectProductContext(order, item)}
                                  >
                                    <img src={itemImage(item)} alt={itemName(item)} onError={(event) => { event.currentTarget.src = PLACEHOLDER; }} />
                                    <span>
                                      <b>{itemName(item)}</b>
                                      <small>{item.size || "Tiêu chuẩn"} · x{item.quantity || 1} · {money(itemPrice(item))}</small>
                                    </span>
                                    <i className={`fa-solid ${selected ? "fa-circle-check" : "fa-chevron-right"}`} />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedContext && (
                    <div className="support-context-preview">
                      <img src={itemImage(selectedContext.item)} alt="" onError={(event) => { event.currentTarget.src = PLACEHOLDER; }} />
                      <div>
                        <b>{itemName(selectedContext.item)}</b>
                        <small>{orderCode(selectedContext.order)} · {selectedContext.item.size || "Tiêu chuẩn"}</small>
                      </div>
                      <button type="button" onClick={() => setSelectedContext(null)} aria-label="Bỏ chọn">
                        <i className="fa-solid fa-xmark" />
                      </button>
                    </div>
                  )}

                  <label>Họ tên</label>
                  <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                  <label>Chủ đề</label>
                  <select value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })}>
                    <option>Đơn hàng</option>
                    <option>Sản phẩm</option>
                    <option>Thanh toán & voucher</option>
                    <option>Tài khoản</option>
                    <option>Góp ý dịch vụ</option>
                  </select>
                  <label>Nội dung</label>
                  <textarea rows="4" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Nhập vấn đề cần hỗ trợ..." />
                  <button type="submit">Bắt đầu chat</button>
                </form>
              ) : (
                <>
                  <div className="support-widget-conversation">
                    <div>
                      <b>{activeTicket.productName || activeTicket.topic}</b>
                      <small>{activeTicket.ticketCode} · {statusText[activeTicket.status] || activeTicket.status}</small>
                    </div>
                    {canDeleteTicket(activeTicket) && (
                      <button type="button" onClick={deleteTicket} title="Xóa đoạn chat đã hoàn tất" style={{ border: 0, background: "rgba(239,68,68,.12)", color: "#fca5a5", width: 34, height: 34, borderRadius: 10 }}>
                        <i className="fa-solid fa-trash" />
                      </button>
                    )}
                    {activeTicket.productName && (
                      <div className="support-active-context">
                        <img src={activeTicket.productImageUrl || PLACEHOLDER} alt="" onError={(event) => { event.currentTarget.src = PLACEHOLDER; }} />
                        <span>
                          <b>{activeTicket.productName}</b>
                          <small>{activeTicket.orderCode || `#${activeTicket.orderId}`} · {activeTicket.productSize || "Tiêu chuẩn"}</small>
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="support-widget-messages" ref={messagesBoxRef}>
                    {messages.length === 0 && <div className="support-widget-empty">Hãy gửi tin nhắn đầu tiên.</div>}
                    {messages.map((msg) => (
                      <div className={`support-bubble ${msg.senderName === "Hệ thống" ? "system" : (msg.senderType === "ADMIN" ? "customer" : "admin")}`} key={msg.id}>
                        <small>{msg.senderType === "ADMIN" ? "SportZone" : msg.senderName || "Bạn"}</small>
                        <p>{msg.message}</p>
                        <time>{msg.createdAt ? new Date(msg.createdAt).toLocaleString("vi-VN") : ""}</time>
                      </div>
                    ))}
                  </div>
                  <form className="support-widget-reply" onSubmit={sendReply}>
                    <input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Nhập tin nhắn..." />
                    <button type="submit" disabled={!reply.trim()}><i className="fa-solid fa-paper-plane" /></button>
                  </form>
                </>
              )}
            </>
          )}
        </section>
      )}
    </div>,
    document.body
  );
}

export default SupportChatWidget;
