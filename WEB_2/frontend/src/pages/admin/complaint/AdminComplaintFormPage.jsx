import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { getComplaints, updateComplaint } from "../../../services/contentService";
import { showToast } from "../../../services/shopConfigService";
import { parseComplaintPayload } from "../../../utils/complaintPayload";
import "../../../styles/AdminStyles.css";

const statusConfig = {
  NEW:        { cls: "adm-status--pending",   label: "Chờ xử lý",   icon: "fa-clock" },
  PENDING:    { cls: "adm-status--pending",   label: "Chờ xử lý",   icon: "fa-clock" },
  PROCESSING: { cls: "adm-status--confirmed", label: "Đang xử lý",  icon: "fa-gear" },
  RESOLVED:   { cls: "adm-status--resolved",  label: "Đã giải quyết", icon: "fa-circle-check" },
  REJECTED:   { cls: "adm-status--cancelled", label: "Từ chối",     icon: "fa-ban" },
};

function AdminComplaintFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (location.state?.complaint) {
        setComplaint(location.state.complaint);
        setLoading(false);
      } else {
        try {
          const res = await getComplaints();
          const found = res.find(c => String(c.id) === String(id));
          if (found) {
            setComplaint(found);
          } else {
            showToast("Không tìm thấy khiếu nại", "error");
            navigate("/admin/complaints");
          }
        } catch (error) {
          showToast("Lỗi tải khiếu nại", "error");
          navigate("/admin/complaints");
        } finally {
          setLoading(false);
        }
      }
    };
    init();
  }, [id, location.state, navigate]);

  const resolve = async (status, resolution) => {
    if (!window.confirm(`Xác nhận chuyển trạng thái thành: ${statusConfig[status]?.label}?`)) return;
    setSaving(true);
    try {
      const agent = sessionStorage.getItem("email") || sessionStorage.getItem("username") || "customer-care";
      await updateComplaint(id, { status, resolution, assignedTo: complaint.assignedTo || agent });
      showToast("Đã xử lý khiếu nại", "success");
      setComplaint(prev => ({ ...prev, status, resolution, assignedTo: prev.assignedTo || agent }));
    } catch (error) {
      showToast("Lỗi xử lý khiếu nại", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !complaint) {
    return <AdminLayout><div className="text-center mt-5"><div className="spinner-border text-primary" /></div></AdminLayout>;
  }

  const sc = statusConfig[complaint.status] || statusConfig.NEW;
  const payload = parseComplaintPayload(complaint.message);
  const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
  const dateTime = (value) => value ? new Date(value).toLocaleString("vi-VN") : "";

  return (
    <AdminLayout>
      <div className="adm-page-header mb-4">
        <div className="adm-page-eyebrow">Chăm sóc khách hàng</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">Chi tiết khiếu nại #{complaint.ticketCode || complaint.id}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-md-8">
          <div className="adm-panel">
            <div className="adm-panel-head">
              <span className="adm-panel-title"><i className="fa-solid fa-circle-info"></i> Thông tin khiếu nại</span>
            </div>
            <div className="adm-panel-body">
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <span className={`adm-badge ${sc.cls}`}>
                  <i className={`fa-solid ${sc.icon}`}></i> {sc.label}
                </span>
                {complaint.orderId && (
                  <span className="adm-badge adm-badge--muted">Đơn #{complaint.orderId}</span>
                )}
              </div>
              
              <div style={{ background: "rgba(255,255,255,0.03)", padding: 16, borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: 8 }}>Nội dung phản ánh:</div>
                <p style={{ color: "#e2e8f0", lineHeight: 1.6, margin: 0, fontSize: "1rem" }}>
                  <b>{payload.reason}</b>{payload.description ? `: ${payload.description}` : ""}
                </p>
              </div>

              {payload.order && (
                <div style={{ marginTop: 16, background: "rgba(255,107,0,0.07)", padding: 16, borderRadius: 8, border: "1px solid rgba(255,107,0,0.2)" }}>
                  <div style={{ color: "#fb923c", fontSize: "0.85rem", marginBottom: 8, fontWeight: 700 }}>Snapshot đơn hàng</div>
                  <div style={{ color: "#e2e8f0", display: "grid", gap: 6 }}>
                    <div><b>{payload.order.code || `#${complaint.orderId}`}</b> · {dateTime(payload.order.createdAt)} · {payload.order.paymentMethod || "COD"}</div>
                    <div>{payload.order.recipientName || "-"} · {payload.order.phone || "-"} · {payload.order.deliveryAddress || "-"}</div>
                    <div style={{ color: "#FF6B00", fontWeight: 800 }}>{money(payload.order.total)}</div>
                  </div>
                </div>
              )}

              {payload.items.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: 10 }}>Sản phẩm liên quan:</div>
                  <div style={{ display: "grid", gap: 10 }}>
                    {payload.items.map((item, index) => (
                      <div key={item.id || index} style={{ display: "flex", gap: 12, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, padding: 12 }}>
                        <img src={item.imageUrl || "https://placehold.co/96x96"} alt={item.name || "Sản phẩm"} style={{ width: 76, height: 76, objectFit: "cover", borderRadius: 8 }} />
                        <div>
                          <div style={{ color: "#fff", fontWeight: 700 }}>{item.name || "Sản phẩm"}</div>
                          <div style={{ color: "#94a3b8", fontSize: ".85rem" }}>Mã {item.sku || "-"} · Size {item.size || "Tiêu chuẩn"}{item.color ? ` · Màu ${item.color}` : ""}</div>
                          <div style={{ color: "#fb923c", fontSize: ".9rem", marginTop: 4 }}>{money(item.unitPrice)} x {item.quantity} = {money(item.subTotal || Number(item.unitPrice || 0) * Number(item.quantity || 1))}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {payload.attachments.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: 10 }}>Ảnh/video minh chứng:</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                    {payload.attachments.map((file, index) => (
                      <div key={file.url || index} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, padding: 8 }}>
                        {file.kind === "video" || file.type?.startsWith("video/")
                          ? <video src={file.url} controls style={{ width: "100%", borderRadius: 6, maxHeight: 220, background: "#000" }} />
                          : <img src={file.url} alt={file.name || "Minh chứng"} style={{ width: "100%", borderRadius: 6, maxHeight: 220, objectFit: "cover" }} />}
                        <div style={{ color: "#cbd5e1", fontSize: ".8rem", marginTop: 6, wordBreak: "break-word" }}>{file.name || file.url}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {complaint.resolution && (
                <div style={{
                  marginTop: 16, padding: "16px",
                  background: "rgba(52,211,153,0.07)",
                  border: "1px solid rgba(52,211,153,0.2)",
                  borderRadius: 8, color: "#34d399"
                }}>
                  <div style={{ fontSize: "0.85rem", marginBottom: 8, color: "#10b981", fontWeight: 600 }}>Kết quả xử lý:</div>
                  <div style={{ fontSize: "1rem" }}>
                    <i className="fa-solid fa-check me-2"></i> {complaint.resolution}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="adm-panel" style={{ position: "sticky", top: "1rem" }}>
            <div className="adm-panel-head">
              <span className="adm-panel-title"><i className="fa-solid fa-wrench"></i> Thao tác xử lý</span>
            </div>
            <div className="adm-panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <button 
                disabled={saving}
                className="adm-btn adm-btn--indigo" 
                onClick={() => resolve("PROCESSING", "Đang kiểm tra")}
              >
                <i className="fa-solid fa-gear"></i> Đánh dấu đang tiếp nhận
              </button>
              <button 
                disabled={saving}
                className="adm-btn adm-btn--success" 
                onClick={() => resolve("RESOLVED", "Đổi món hoặc giao lại")}
              >
                <i className="fa-solid fa-rotate-right"></i> Giải quyết: Đổi / Giao lại
              </button>
              <button 
                disabled={saving}
                className="adm-btn adm-btn--cyan" 
                onClick={() => resolve("RESOLVED", "Tặng voucher")}
              >
                <i className="fa-solid fa-ticket"></i> Giải quyết: Tặng voucher
              </button>
              <button 
                disabled={saving}
                className="adm-btn adm-btn--danger" 
                onClick={() => resolve("REJECTED", "Không đủ điều kiện xử lý")}
              >
                <i className="fa-solid fa-ban"></i> Từ chối khiếu nại
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminComplaintFormPage;
