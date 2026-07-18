import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import UserLayout from "../../../layouts/UserLayout";
import { createComplaint, uploadComplaintMedia } from "../../../services/contentService";
import { getOrdersByUser } from "../../../services/orderService";
import { showToast } from "../../../services/shopConfigService";

const reasonOptions = [
  "Sản phẩm bị hư hỏng",
  "Giao sai sản phẩm",
  "Không nhận được hàng",
  "Khác",
];

function OrderComplaintPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [reason, setReason] = useState(reasonOptions[0]);
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (order) return;
    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      setLoading(false);
      return;
    }
    getOrdersByUser(userId)
      .then((response) => setOrder((response.data || []).find((item) => String(item.id) === String(orderId)) || null))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [order, orderId]);

  const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
  const dateTime = (value) => value ? new Date(value).toLocaleString("vi-VN") : "";
  const orderCode = order?.orderCode || `#${order?.id || orderId}`;
  const getItemImage = (item) => item.productImageUrl || item.imageUrl || item.product?.imageUrl || "https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=600&auto=format&fit=crop";

  const submitComplaint = async (event) => {
    event.preventDefault();
    if (!order || order.status !== "COMPLETED") return showToast("Chỉ có đơn đã hoàn thành mới được gửi khiếu nại.", "error");
    if (!files.length) return showToast("Vui lòng đính kèm ít nhất 1 ảnh hoặc video để shop kiểm tra.", "error");
    setSubmitting(true);
    try {
      const attachments = await Promise.all(files.map(async (file) => {
        const response = await uploadComplaintMedia(file);
        return { ...response.data, kind: file.type.startsWith("video/") ? "video" : "image" };
      }));
      await createComplaint({
        orderId: order.id,
        reason,
        description,
        attachments,
        items: (order.items || []).map((item) => ({
          id: item.id,
          productId: item.sourceProductId || item.product?.id,
          name: item.productNameSnapshot || item.product?.productName || "Sản phẩm",
          sku: item.sku || "",
          size: item.size || "Tiêu chuẩn",
          color: item.color || "",
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subTotal: item.subTotal,
          imageUrl: getItemImage(item),
        })),
        order: {
          id: order.id,
          code: orderCode,
          status: order.status,
          total: order.total || order.totalAmount || order.totalPrice,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          createdAt: order.createdAt || order.orderedDate,
          recipientName: order.recipientName,
          phone: order.phone,
          deliveryAddress: order.deliveryAddress,
          district: order.district,
        },
        userId: sessionStorage.getItem("userId"),
        userName: sessionStorage.getItem("email") || "Khách hàng",
      });
      showToast("Đã gửi khiếu nại kèm ảnh/video đến bộ phận hỗ trợ.");
      navigate("/orders", { replace: true });
    } catch (error) {
      showToast(error.response?.data?.message || "Không thể gửi khiếu nại, vui lòng thử lại.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UserLayout>
      <div className="container mt-4 pb-5">
        <Link to="/orders" className="btn btn-outline-light btn-sm mb-3"><i className="fa-solid fa-arrow-left me-2"></i>Quay lại đơn hàng</Link>
        {loading ? (
          <div className="text-center my-5"><div className="spinner-border text-danger" /></div>
        ) : !order ? (
          <div className="alert alert-dark border-secondary text-white">Không tìm thấy đơn hàng.</div>
        ) : order.status !== "COMPLETED" ? (
          <div className="alert alert-warning">Chỉ đơn đã hoàn thành mới được gửi khiếu nại.</div>
        ) : (
          <form className="rounded-3 overflow-hidden" style={{ background: "#111", border: "1px solid #2a2a2a", color: "#fff" }} onSubmit={submitComplaint}>
            <div className="p-4" style={{ borderBottom: "1px solid #252525" }}>
              <h3 className="fw-bold mb-1">Gửi khiếu nại đơn {orderCode}</h3>
              <small className="text-muted">{dateTime(order.createdAt || order.orderedDate)} | Tổng thanh toán {money(order.total || order.totalAmount || order.totalPrice)}</small>
            </div>
            <div className="p-4">
              <div className="d-flex flex-column gap-2 mb-4">
                {(order.items || []).map((item, index) => (
                  <div className="d-flex gap-3 rounded-3 p-3" style={{ background: "#181818", border: "1px solid #2b2b2b" }} key={item.id || index}>
                    <img src={getItemImage(item)} alt={item.productNameSnapshot || "Sản phẩm"} style={{ width: 86, height: 86, objectFit: "cover", borderRadius: 8 }} />
                    <div className="flex-grow-1">
                      <div className="fw-bold text-white">{item.productNameSnapshot || item.product?.productName || "Sản phẩm"}</div>
                      <small className="text-muted">Mã {item.sku || "-"} | Kích cỡ {item.size || "Tiêu chuẩn"}{item.color ? ` | Màu ${item.color}` : ""}</small>
                      <div className="small mt-2" style={{ color: "#FF6B00" }}>{money(item.unitPrice)} x {item.quantity} = {money(item.subTotal || Number(item.unitPrice || 0) * Number(item.quantity || 1))}</div>
                    </div>
                  </div>
                ))}
              </div>
              <label className="form-label text-muted">Lý do</label>
              <select className="form-select mb-3" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} value={reason} onChange={(event) => setReason(event.target.value)}>
                {reasonOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
              <label className="form-label text-muted">Mô tả chi tiết</label>
              <textarea className="form-control mb-3" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} rows="5" value={description} onChange={(event) => setDescription(event.target.value)} required />
              <label className="form-label text-muted">Ảnh / video minh chứng <b className="text-danger">*</b></label>
              <input type="file" multiple accept="image/*,video/*" className="form-control" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} onChange={(event) => setFiles(Array.from(event.target.files || []))} required />
              {files.length > 0 && <div className="d-flex flex-wrap gap-2 mt-3">{files.map((file, index) => <span key={`${file.name}-${index}`} className="badge bg-dark border border-secondary text-white">{file.name}</span>)}</div>}
            </div>
            <div className="p-4 d-flex justify-content-end gap-2" style={{ borderTop: "1px solid #252525" }}>
              <button type="button" className="btn btn-outline-light" onClick={() => navigate("/orders")}>Hủy</button>
              <button type="submit" className="btn btn-danger" disabled={submitting}>{submitting ? "Đang gửi..." : "Gửi khiếu nại"}</button>
            </div>
          </form>
        )}
      </div>
    </UserLayout>
  );
}

export default OrderComplaintPage;
