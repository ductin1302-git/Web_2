import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  deleteAdminSupportRequest,
  getSupportMessages,
  getSupportRequests,
  sendAdminSupportMessage,
  updateSupportRequest,
} from "../../services/contentService";
import { showToast } from "../../services/shopConfigService";
import useAutoRefresh from "../../hooks/useAutoRefresh";
import useDraggable from "../../hooks/useDraggable";
import { getSessionRole } from "../../utils/authSession";

const statusText = {
  NEW: "Mới",
  CUSTOMER_REPLY: "Khách vừa nhắn",
  PROCESSING: "Đang hỗ trợ",
  RESOLVED: "Đã xử lý",
  CLOSED: "Đã đóng",
};
const canDeleteTicket = (ticket) => ["RESOLVED", "CLOSED"].includes(ticket?.status);
const normalizeAgent = (value) => String(value || "").trim().toLowerCase();
const isCustomerCare = () => getSessionRole() === "CUSTOMER_CARE";
const currentAgentEmail = () => sessionStorage.getItem("email") || sessionStorage.getItem("username") || "SportZone Support";

const sameBySignature = (left, right, pick) => {
  if (left.length !== right.length) return false;
  return left.every((item, index) => pick(item) === pick(right[index]));
};

function AdminSupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const messagesBoxRef = useRef(null);
  
  const { position, handlers, hasDragged, onPointerDown } = useDraggable();

  const active = useMemo(
    () => tickets.find((ticket) => ticket.id === activeId) || tickets[0],
    [tickets, activeId]
  );

  const waitingCount = tickets.filter((ticket) => ["NEW", "CUSTOMER_REPLY"].includes(ticket.status)).length;

  const loadTickets = async (silent = false) => {
    try {
      const agent = normalizeAgent(currentAgentEmail());
      const data = (await getSupportRequests())
        .filter((ticket) => !isCustomerCare() || !ticket.assignedTo || normalizeAgent(ticket.assignedTo) === agent)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
      setTickets((current) => sameBySignature(current, data, (item) => `${item.id}:${item.status}:${item.updatedAt}:${item.assignedTo}:${item.priority}`) ? current : data);
      if (!activeId && data.length) setActiveId(data[0].id);
    } catch {
      if (!silent) showToast("Không tải được inbox hỗ trợ", "error");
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
        
        if (isNearBottom) {
          requestAnimationFrame(() => {
            if (messagesBoxRef.current) {
              messagesBoxRef.current.scrollTop = messagesBoxRef.current.scrollHeight;
            }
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
    window.addEventListener("admin-support-chat-open", openWidget);
    return () => window.removeEventListener("admin-support-chat-open", openWidget);
  }, []);

  useEffect(() => {
    loadTickets(true);
  }, []);

  useEffect(() => {
    if (open && active?.id) {
      loadMessages(active.id, true, true);
    }
  }, [open, active?.id]);

  useAutoRefresh(() => {
    loadTickets(true);
    if (open && active?.id) loadMessages(active.id, true, false);
  }, { intervalMs: 3000, enabled: true });

  const sendReply = async (event) => {
    event.preventDefault();
    if (!active || !reply.trim()) return;
    const previousReply = reply;
    setReply("");
    try {
      const agent = currentAgentEmail();
      await sendAdminSupportMessage(active.id, { message: previousReply, senderName: agent, senderEmail: agent });
      await Promise.all([loadMessages(active.id, true, true), loadTickets(true)]);
    } catch {
      setReply(previousReply);
      showToast("Không gửi được phản hồi", "error");
    }
  };

  const quickResolve = async () => {
    if (!active) return;
    try {
      await updateSupportRequest(active.id, { status: "RESOLVED", resolution: "Đã hỗ trợ khách hàng", assignedTo: active.assignedTo || currentAgentEmail() });
      await loadTickets(true);
      showToast("Đã hoàn tất ticket");
    } catch {
      showToast("Không cập nhật được ticket", "error");
    }
  };

  const deleteTicket = async () => {
    if (!active || !canDeleteTicket(active)) return;
    if (!window.confirm("Xóa đoạn chat hỗ trợ này? Ticket sẽ biến mất ở cả trang admin và người dùng.")) return;
    try {
      await deleteAdminSupportRequest(active.id);
      setMessages([]);
      setActiveId(null);
      await loadTickets(true);
      showToast("Đã xóa đoạn chat hỗ trợ");
    } catch (error) {
      showToast(error.response?.data?.message || "Không xóa được đoạn chat hỗ trợ", "error");
    }
  };

  return createPortal(
    <div 
      className="admin-chat-widget"
      style={{ 
        marginRight: -position.x, 
        marginBottom: -position.y, 
        touchAction: 'none' 
      }}
      onPointerDown={(e) => onPointerDown(e, '.admin-chat-launcher, .admin-chat-header')}
      {...handlers}
    >
      {!open && (
        <button 
          type="button" 
          className="admin-chat-launcher" 
          onClick={() => { if (!hasDragged.current) setOpen(true); }} 
          aria-label="Mở inbox hỗ trợ"
        >
          <i className="fa-solid fa-headset"></i>
          {waitingCount > 0 && <span>{waitingCount > 9 ? "9+" : waitingCount}</span>}
        </button>
      )}

      {open && (
        <section className="admin-chat-panel">
          <header className="admin-chat-header" style={{ cursor: "grab" }}>
            <div>
              <strong>Inbox hỗ trợ</strong>
              <small>{waitingCount ? `${waitingCount} ticket cần phản hồi` : "Tất cả ticket đã ổn định"}</small>
            </div>
            <button type="button" onClick={() => setOpen(false)} title="Thu nhỏ"><i className="fa-solid fa-minus"></i></button>
          </header>

          <div className="admin-chat-body">
            <aside className="admin-chat-threads">
              {tickets.length === 0 && <p>Chưa có ticket.</p>}
              {tickets.map((ticket) => (
                <button type="button" className={active?.id === ticket.id ? "active" : ""} key={ticket.id} onClick={() => setActiveId(ticket.id)}>
                  <b>{ticket.name || "Khách hàng"}</b>
                  <span>{ticket.topic}</span>
                  <small>{statusText[ticket.status] || ticket.status}</small>
                </button>
              ))}
            </aside>

            <div className="admin-chat-main">
              {active ? (
                <>
                  <div className="admin-chat-conversation">
                    <div>
                      <b>{active.name || "Khách hàng"}</b>
                      <small>{active.ticketCode} · {active.email || "Chưa có email"}</small>
                    </div>
                    <button type="button" onClick={quickResolve} title="Đánh dấu hoàn tất"><i className="fa-solid fa-check"></i></button>
                  </div>

                  {canDeleteTicket(active) && (
                    <button type="button" onClick={deleteTicket} title="Xóa đoạn chat đã hoàn tất" style={{ alignSelf: "flex-end", margin: "8px 12px 0", border: 0, background: "rgba(239,68,68,.12)", color: "#fca5a5", width: 34, height: 34, borderRadius: 10 }}>
                      <i className="fa-solid fa-trash"></i>
                    </button>
                  )}

                  <div className="admin-chat-messages" ref={messagesBoxRef}>
                    {messages.map((msg) => (
                      <div className={`support-bubble ${msg.senderName === "Hệ thống" ? "system" : (msg.senderType === "ADMIN" ? "admin" : "customer")}`} key={msg.id}>
                        <small>{msg.senderType === "ADMIN" ? msg.senderName || "SportZone" : msg.senderName || active.name}</small>
                        <p>{msg.message}</p>
                        <time>{msg.createdAt ? new Date(msg.createdAt).toLocaleString("vi-VN") : ""}</time>
                      </div>
                    ))}
                  </div>

                  <form className="admin-chat-reply" onSubmit={sendReply}>
                    <input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Nhập phản hồi..." />
                    <button type="submit" disabled={!reply.trim()}><i className="fa-solid fa-paper-plane"></i></button>
                  </form>
                </>
              ) : (
                <div className="admin-chat-empty">Chọn một ticket để chat.</div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>,
    document.body
  );
}

export default AdminSupportChatWidget;
