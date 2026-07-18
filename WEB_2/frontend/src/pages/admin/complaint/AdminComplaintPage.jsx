import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { getComplaints, updateComplaint } from "../../../services/contentService";
import { parseComplaintPayload } from "../../../utils/complaintPayload";
import { getSessionRole } from "../../../utils/authSession";
import "../../../styles/AdminStyles.css";

const statusConfig = {
  NEW:        { cls: "adm-status--pending",   label: "Chờ xử lý",   icon: "fa-clock" },
  PENDING:    { cls: "adm-status--pending",   label: "Chờ xử lý",   icon: "fa-clock" },
  PROCESSING: { cls: "adm-status--confirmed", label: "Đang xử lý",  icon: "fa-gear" },
  RESOLVED:   { cls: "adm-status--resolved",  label: "Đã giải quyết", icon: "fa-circle-check" },
  REJECTED:   { cls: "adm-status--cancelled", label: "Từ chối",     icon: "fa-ban" },
};
const normalizeAgent = (value) => String(value || "").trim().toLowerCase();
const currentAgentEmail = () => sessionStorage.getItem("email") || sessionStorage.getItem("username") || "";

function AdminComplaintPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  const load = () => getComplaints().then(data => {
    const agent = normalizeAgent(currentAgentEmail());
    const visible = getSessionRole() === "CUSTOMER_CARE"
      ? data.filter((item) => !item.assignedTo || normalizeAgent(item.assignedTo) === agent)
      : data;
    setItems(visible);
    setLoading(false);
  });

  useEffect(() => { load(); }, []);

  const filtered = filter === "ALL" ? items : items.filter(i => filter === "NEW" ? ["NEW", "PENDING"].includes(i.status) : i.status === filter);

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Chăm sóc khách hàng</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Tiếp nhận khiếu nại</h1>
            <p className="adm-page-subtitle">Xử lý các khiếu nại và phản ánh của khách hàng</p>
          </div>
          <span className="adm-badge adm-badge--rose">
            <i className="fa-solid fa-triangle-exclamation"></i> {items.filter(i => ["NEW", "PENDING"].includes(i.status)).length} chờ xử lý
          </span>
        </div>
      </div>

      {/* Filter chips */}
      <div className="adm-chips" style={{ marginBottom: "1.25rem" }}>
        {[["ALL","Tất cả"], ["NEW","Chờ xử lý"], ["PROCESSING","Đang xử lý"], ["RESOLVED","Đã giải quyết"], ["REJECTED","Từ chối"]].map(([v, l]) => (
          <button key={v} className={`adm-chip ${filter === v ? "active" : ""}`} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      {loading ? (
        <div className="adm-empty"><i className="fa-solid fa-spinner fa-spin"></i><p>Đang tải...</p></div>
      ) : filtered.length === 0 ? (
        <div className="adm-panel"><div className="adm-empty"><i className="fa-solid fa-inbox"></i><p>Không có khiếu nại nào.</p></div></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {filtered.map(item => {
            const sc = statusConfig[item.status] || statusConfig.NEW;
            const payload = parseComplaintPayload(item.message);
            return (
              <div key={item.id} className="adm-panel">
                <div className="adm-panel-body">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                        <span className="adm-badge adm-badge--rose" style={{ fontFamily: "monospace" }}>
                          {item.ticketCode || `#${item.id}`}
                        </span>
                        <span className={`adm-badge ${sc.cls}`}>
                          <i className={`fa-solid ${sc.icon}`}></i> {sc.label}
                        </span>
                        {item.orderId && (
                          <span className="adm-badge adm-badge--muted">Đơn #{item.orderId}</span>
                        )}
                      </div>
                      <p style={{ color: "#e2e8f0", lineHeight: 1.6, margin: "0 0 8px", fontSize: "0.95rem" }}>
                        <b>{payload.reason}</b>{payload.description ? `: ${payload.description}` : ""}
                      </p>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {payload.items.length > 0 && <span className="adm-badge adm-badge--muted">{payload.items.length} sản phẩm</span>}
                        {payload.attachments.length > 0 && <span className="adm-badge adm-badge--muted">{payload.attachments.length} ảnh/video</span>}
                      </div>
                      {item.resolution && (
                        <div style={{
                          marginTop: 10, padding: "8px 14px",
                          background: "rgba(52,211,153,0.07)",
                          border: "1px solid rgba(52,211,153,0.2)",
                          borderRadius: 8, color: "#34d399", fontSize: "0.85rem"
                        }}>
                          <i className="fa-solid fa-check me-2"></i> {item.resolution}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 }}>
                      <button className="adm-btn adm-btn--indigo adm-btn--sm" onClick={() => navigate(`/admin/complaints/${item.id}`, { state: { complaint: item } })}>
                        <i className="fa-solid fa-eye"></i> Xem chi tiết
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminComplaintPage;
