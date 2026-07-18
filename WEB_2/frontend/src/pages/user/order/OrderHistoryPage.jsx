import { useEffect, useState } from "react";
import { cancelOrder, getOrdersByUser, resolveOrderIssue, requestReturn } from "../../../services/orderService";
import { createMoMoPayment } from "../../../services/momoService";
import { createComplaint, uploadComplaintMedia } from "../../../services/contentService";
import { getProducts } from "../../../services/productService";
import { saveRecommendation } from "../../../services/recommendationService";
import { showToast } from "../../../services/shopConfigService";
import UserLayout from "../../../layouts/UserLayout";
import { Link, useNavigate } from "react-router-dom";

const STATUS_TEXT = {
  PAYMENT_PENDING: "Chờ thanh toán",
  PAYMENT_FAILED: "Thanh toán không thành công",
  PENDING_CONFIRMATION: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PREPARING: "Đang chuẩn bị",
  SHIPPING: "Đang giao",
  COMPLETED: "Đã giao",
  CANCELLED: "Đã hủy",
  REJECTED: "Bị từ chối",
  PENDING_USER_DECISION: "Chờ quyết định",
  RETURN_REQUESTED: "Yêu cầu trả hàng",
  REFUNDED: "Đã hoàn tiền",
};

const PAYMENT_STATUS_TEXT = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  UNPAID: "Chưa thanh toán",
};

const TRACKING_STEPS = [
  { key: "PENDING_CONFIRMATION", label: "Tiếp nhận", icon: "fa-receipt" },
  { key: "CONFIRMED", label: "Xác nhận", icon: "fa-circle-check" },
  { key: "PREPARING", label: "Đóng gói", icon: "fa-box-open" },
  { key: "SHIPPING", label: "Vận chuyển", icon: "fa-truck-fast" },
  { key: "COMPLETED", label: "Hoàn tất", icon: "fa-house-circle-check" },
];

const terminalStatuses = new Set(["CANCELLED", "REJECTED", "REFUNDED"]);

function OrderHistoryPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("PROCESSING");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [complaintOrder, setComplaintOrder] = useState(null);
  const [reason, setReason] = useState("Sản phẩm bị hư hỏng");
  const [description, setDescription] = useState("");
  const [complaintFiles, setComplaintFiles] = useState([]);
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewProductId, setReviewProductId] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImageBase64, setReviewImageBase64] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrders = async () => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      const response = await getOrdersByUser(userId);
      const nextOrders = (response.data || []).sort((a, b) => Number(b.id) - Number(a.id));
      setOrders(nextOrders);
      setSelectedOrder((current) => current ? nextOrders.find((order) => order.id === current.id) || current : current);
    } catch (error) {
      console.error("Lỗi lấy lịch sử đơn hàng:", error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    getProducts()
      .then((response) => setProducts(response.data || []))
      .catch((error) => console.error("Lỗi lấy sản phẩm:", error));
  }, []);

  const filteredOrders = orders.filter((order) => {
    if (activeTab === "ALL") return true;
    if (activeTab === "PROCESSING") return ["PAYMENT_PENDING", "PAYMENT_FAILED", "PENDING_CONFIRMATION", "CONFIRMED", "PREPARING", "SHIPPING", "PENDING_USER_DECISION", "RETURN_REQUESTED"].includes(order.status);
    if (activeTab === "COMPLETED") return order.status === "COMPLETED";
    if (activeTab === "CANCELLED") return ["CANCELLED", "REJECTED", "REFUNDED"].includes(order.status);
    return true;
  });

  const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
  const dateTime = (value) => value ? new Date(value).toLocaleString("vi-VN") : "";
  const orderCode = (order) => order.orderCode || `#${order.id}`;
  const paymentStatusText = (order) => PAYMENT_STATUS_TEXT[order.paymentStatus] || order.paymentStatus || "Chưa thanh toán";
  const canRetryPayment = (order) => order.paymentMethod === "MOMO" && ["PENDING", "FAILED"].includes(order.paymentStatus) && ["PAYMENT_PENDING", "PAYMENT_FAILED"].includes(order.status);
  
  const getProduct = (item) => products.find((p) => Number(p.id) === Number(item.sourceProductId || item.product?.id));
  const getItemImage = (item) => item.productImageUrl || item.imageUrl || getProduct(item)?.imageUrl || item.product?.imageUrl || "https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=600&auto=format&fit=crop";

  const currentStepIndex = (order) => {
    if (terminalStatuses.has(order.status)) return -1;
    const direct = TRACKING_STEPS.findIndex((step) => step.key === order.status);
    if (direct >= 0) return direct;
    const historyKeys = new Set((order.statusHistory || []).map((item) => item.status));
    for (let index = TRACKING_STEPS.length - 1; index >= 0; index -= 1) {
      if (historyKeys.has(TRACKING_STEPS[index].key)) return index;
    }
    return 0;
  };

  const handleCancel = async (orderId) => {
    const cancelReason = window.prompt("Lý do hủy đơn:", "Tôi muốn thay đổi đơn hàng");
    if (!cancelReason) return;
    try {
      const response = await cancelOrder(orderId, cancelReason);
      setOrders((current) => current.map((order) => order.id === orderId ? response.data : order));
      showToast("Đã hủy đơn hàng");
    } catch (error) {
      showToast(error.response?.data?.message || "Không thể hủy đơn hàng", "error");
    }
  };

  const handleResolveIssue = async (orderId, action) => {
    const userId = sessionStorage.getItem("userId");
    try {
      const response = await resolveOrderIssue(orderId, userId, action);
      setOrders((current) => current.map((order) => order.id === orderId ? response.data : order));
      setSelectedOrder((current) => current?.id === orderId ? response.data : current);
      showToast(action === "CONTINUE" ? "Đã xác nhận tiếp tục đơn hàng." : "Đã hủy đơn hàng thành công.");
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi xử lý", "error");
    }
  };

  const handleReturn = async (orderId) => {
    const returnReason = window.prompt("Lý do trả hàng/hoàn tiền:", "Sản phẩm bị lỗi");
    if (!returnReason) return;
    try {
      const response = await requestReturn(orderId, returnReason);
      setOrders((current) => current.map((order) => order.id === orderId ? response.data : order));
      setSelectedOrder((current) => current?.id === orderId ? response.data : current);
      showToast("Đã gửi yêu cầu trả hàng, vui lòng chờ xử lý", "success");
    } catch (error) {
      showToast(error.response?.data?.message || "Không thể yêu cầu trả hàng", "error");
    }
  };

  const handleRetryPayment = async (order) => {
    try {
      showToast("Đang mở lại cổng thanh toán MoMo...");
      const response = await createMoMoPayment(order.id, Number(order.total || order.totalAmount || 0), "Thanh toán lại đơn hàng " + (order.orderCode || order.id));
      if (response.data?.payUrl) {
        window.location.href = response.data.payUrl;
        return;
      }
      showToast("MoMo chưa trả về link thanh toán, vui lòng thử lại.", "error");
    } catch (error) {
      console.error("Retry MoMo failed", error);
      showToast(error.response?.data?.message || "Không thể thanh toán lại MoMo.", "error");
    }
  };

  const submitComplaint = async (event) => {
    event.preventDefault();
    if (!complaintOrder || complaintOrder.status !== "COMPLETED") return showToast("Chỉ có đơn đã hoàn thành mới được gửi khiếu nại.", "error");
    if (!complaintFiles.length) return showToast("Vui lòng đính kèm ít nhất 1 ảnh hoặc video để shop kiểm tra.", "error");
    setSubmittingComplaint(true);
    try {
      const attachments = await Promise.all(complaintFiles.map(async (file) => {
        const response = await uploadComplaintMedia(file);
        return { ...response.data, kind: file.type.startsWith("video/") ? "video" : "image" };
      }));
      const items = (complaintOrder.items || []).map((item) => ({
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
      }));
      await createComplaint({
        orderId: complaintOrder.id,
        reason,
        description,
        attachments,
        items,
        order: {
          id: complaintOrder.id,
          code: orderCode(complaintOrder),
          status: complaintOrder.status,
          total: complaintOrder.total || complaintOrder.totalAmount || complaintOrder.totalPrice,
          paymentMethod: complaintOrder.paymentMethod,
          paymentStatus: complaintOrder.paymentStatus,
          createdAt: complaintOrder.createdAt || complaintOrder.orderedDate,
          recipientName: complaintOrder.recipientName,
          phone: complaintOrder.phone,
          deliveryAddress: complaintOrder.deliveryAddress,
          district: complaintOrder.district,
        },
        userId: sessionStorage.getItem("userId"),
        userName: sessionStorage.getItem("email") || "Khách hàng",
      });
      setComplaintOrder(null);
      setDescription("");
      setComplaintFiles([]);
      showToast("Đã gửi khiếu nại kèm ảnh/video đến bộ phận hỗ trợ.");
    } catch (error) {
      showToast(error.response?.data?.message || "Không thể gửi khiếu nại, vui lòng thử lại.", "error");
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setReviewImageBase64(reader.result);
    reader.readAsDataURL(file);
  };

  const submitReview = async (event) => {
    event.preventDefault();
    const userId = sessionStorage.getItem("userId");
    if (!userId || !reviewProductId) return;
    setSubmittingReview(true);
    try {
      await saveRecommendation(userId, reviewProductId, reviewRating, reviewComment, reviewImageBase64);
      showToast("Gửi đánh giá thành công!");
      setReviewOrder(null);
      setReviewComment("");
      setReviewImageBase64("");
      setReviewRating(5);
    } catch (error) {
      console.error(error);
      showToast("Gửi đánh giá thất bại!", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const openReview = (order) => {
    if (order.status !== "COMPLETED") return showToast("Chỉ đơn đã hoàn thành mới được đánh giá.", "error");
    navigate(`/orders/${order.id}/review`, { state: { order } });
  };

  const openComplaint = (order) => {
    if (order.status !== "COMPLETED") return showToast("Chỉ đơn đã hoàn thành mới được khiếu nại.", "error");
    navigate(`/orders/${order.id}/complaint`, { state: { order } });
  };

  const renderActions = (order, compact = false) => (
    <div className={`d-flex flex-wrap gap-2 ${compact ? "" : "justify-content-end"}`}>
      <button className="btn btn-outline-light btn-sm" onClick={() => setSelectedOrder(order)}>
        <i className="fa-solid fa-eye me-1"></i>Chi tiết
      </button>
      {canRetryPayment(order) && (
        <button className="btn btn-danger btn-sm" onClick={() => handleRetryPayment(order)}>
          <i className="fa-solid fa-credit-card me-1"></i>Thanh toán lại
        </button>
      )}
      {["PENDING_CONFIRMATION", "CONFIRMED"].includes(order.status) && (
        <button className="btn btn-outline-danger btn-sm" onClick={() => handleCancel(order.id)}>Hủy đơn</button>
      )}
      {order.status === "COMPLETED" && (
        <>
          <button className="btn btn-outline-warning btn-sm" onClick={() => openReview(order)}>Đánh giá</button>
          <button className="btn btn-outline-info btn-sm" onClick={() => handleReturn(order.id)}>Trả hàng</button>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => openComplaint(order)}>Khiếu nại</button>
        </>
      )}
    </div>
  );

  return (
    <UserLayout>
      <div className="container mt-4 pb-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center gap-3">
            <Link to="/profile" className="btn rounded-circle d-flex align-items-center justify-content-center" style={{ width: 42, height: 42, background: "#1a1a1a", border: "1px solid #333", color: "#fff" }}>
              <i className="fa-solid fa-arrow-left"></i>
            </Link>
            <div>
              <h3 className="fw-bold mb-1 text-white">Lịch sử mua hàng</h3>
              <small className="text-muted">Theo dõi trạng thái, lộ trình và chi tiết từng đơn hàng</small>
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-4">
          {[["PROCESSING", "Đang xử lý"], ["COMPLETED", "Đã hoàn tất"], ["CANCELLED", "Đã hủy"], ["ALL", "Tất cả"]].map(([key, label]) => (
            <button key={key} className={`btn ${activeTab === key ? "btn-danger" : "btn-outline-danger"}`} onClick={() => setActiveTab(key)}>{label}</button>
          ))}
        </div>

        {loading ? (
          <div className="text-center my-5"><div className="spinner-border text-danger" role="status"><span className="visually-hidden">Đang tải...</span></div></div>
        ) : filteredOrders.length === 0 ? (
          <div className="alert alert-dark border-secondary text-white" style={{ background: "#111" }}>Chưa có đơn hàng nào trong mục này.</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {filteredOrders.map((order) => {
              const firstItems = (order.items || []).slice(0, 3);
              return (
                <article className="rounded-3 overflow-hidden" style={{ background: "#111", border: "1px solid #2a2a2a", color: "#fff" }} key={order.id}>
                  <div className="p-4 d-flex flex-wrap justify-content-between gap-3" style={{ borderBottom: "1px solid #252525" }}>
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h5 className="mb-0 text-white">{orderCode(order)}</h5>
                        <span className={`badge ${terminalStatuses.has(order.status) ? "bg-secondary" : order.status === "COMPLETED" ? "bg-success" : "bg-danger"}`}>
                          {STATUS_TEXT[order.status] || order.status}
                        </span>
                      </div>
                      <small className="text-muted">{dateTime(order.createdAt || order.orderedDate)} | {order.paymentMethod || "COD"} | {paymentStatusText(order)}</small>
                    </div>
                    <div className="text-end">
                      <div className="small text-muted">Tổng thanh toán</div>
                      <div className="fs-5 fw-bold" style={{ color: "#FF6B00" }}>{money(order.total || order.totalAmount || order.totalPrice)}</div>
                    </div>
                  </div>

                  <div className="p-4">
                    <TrackingBar order={order} currentIndex={currentStepIndex(order)} />
                    <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between mt-4">
                      <div className="d-flex flex-wrap gap-2">
                        {firstItems.map((item, index) => (
                          <div key={item.id || index} className="d-flex align-items-center gap-2 rounded-3 px-2 py-2" style={{ background: "#181818", border: "1px solid #2b2b2b", minWidth: 220 }}>
                            <img src={getItemImage(item)} alt={item.productNameSnapshot || "Sản phẩm"} style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 8 }} />
                            <div style={{ minWidth: 0 }}>
                              <div className="fw-semibold text-truncate text-white" style={{ maxWidth: 180 }}>{item.productNameSnapshot || item.product?.productName || "Sản phẩm"}</div>
                              <small className="text-muted">x{item.quantity} | {item.size || "Tiêu chuẩn"}</small>
                            </div>
                          </div>
                        ))}
                        {(order.items || []).length > 3 && <div className="small text-muted align-self-center">+{order.items.length - 3} sản phẩm khác</div>}
                      </div>
                      {renderActions(order)}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            money={money}
            dateTime={dateTime}
            orderCode={orderCode}
            statusText={STATUS_TEXT}
            currentStepIndex={currentStepIndex(selectedOrder)}
            getItemImage={getItemImage}
            getProduct={getProduct}
            onClose={() => setSelectedOrder(null)}
            renderActions={renderActions}
            paymentStatusText={paymentStatusText}
          />
        )}

        {complaintOrder && (
          <div className="modal d-block" tabIndex="-1" style={{ background: "rgba(0,0,0,.85)" }}>
            <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
              <form className="modal-content rounded-4" style={{ background: "#1a1a1a", border: "1px solid #333", color: "#fff" }} onSubmit={submitComplaint}>
                <div className="modal-header" style={{ borderBottom: "1px solid #333" }}>
                  <h5 className="modal-title">Gửi khiếu nại đơn {orderCode(complaintOrder)}</h5>
                  <button type="button" className="btn-close btn-close-white" onClick={() => setComplaintOrder(null)}></button>
                </div>
                <div className="modal-body">
                  <div className="row g-3 mb-4">
                    <div className="col-lg-7">
                      <div className="rounded-3 p-3 h-100" style={{ background: "#111", border: "1px solid #333" }}>
                        <div className="d-flex justify-content-between gap-3 mb-2">
                          <strong className="text-white">Thông tin đơn hàng</strong>
                          <span style={{ color: "#FF6B00", fontWeight: 800 }}>{money(complaintOrder.total || complaintOrder.totalAmount || complaintOrder.totalPrice)}</span>
                        </div>
                        <small className="text-muted d-block">{dateTime(complaintOrder.createdAt || complaintOrder.orderedDate)} | {complaintOrder.paymentMethod || "COD"} | {paymentStatusText(complaintOrder)}</small>
                        <small className="text-muted d-block mt-1">{complaintOrder.recipientName || "-"} | {complaintOrder.phone || "-"} | {complaintOrder.deliveryAddress || "-"}</small>
                      </div>
                    </div>
                    <div className="col-lg-5">
                      <div className="rounded-3 p-3 h-100" style={{ background: "rgba(255,107,0,.08)", border: "1px solid rgba(255,107,0,.25)" }}>
                        <strong style={{ color: "#FF6B00" }}>Yêu cầu minh chứng</strong>
                        <p className="small text-muted mb-0 mt-2">Vui lòng gửi ảnh hoặc video rõ sản phẩm, lỗi/sự cố, tem nhãn hoặc phụ kiện liên quan để shop kiểm tra nhanh nhất.</p>
                      </div>
                    </div>
                  </div>
                  <div className="d-flex flex-column gap-2 mb-4">
                    {(complaintOrder.items || []).map((item, index) => (
                      <div className="d-flex gap-3 rounded-3 p-3" style={{ background: "#111", border: "1px solid #333" }} key={item.id || index}>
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
                  <select className="form-select mb-3" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} value={reason} onChange={(e) => setReason(e.target.value)}>
                    <option value="Sản phẩm bị hư hỏng">Sản phẩm bị hư hỏng</option>
                    <option value="Giao sai sản phẩm">Giao sai sản phẩm</option>
                    <option value="Không nhận được hàng">Không nhận được hàng</option>
                    <option value="Khác">Khác</option>
                  </select>
                  <label className="form-label text-muted">Mô tả chi tiết</label>
                  <textarea className="form-control mb-3" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} rows="4" value={description} onChange={(e) => setDescription(e.target.value)} required></textarea>
                  <label className="form-label text-muted">Ảnh / video minh chứng <b className="text-danger">*</b></label>
                  <input type="file" multiple accept="image/*,video/*" className="form-control" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} onChange={(event) => setComplaintFiles(Array.from(event.target.files || []))} required />
                  {complaintFiles.length > 0 && (
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      {complaintFiles.map((file, index) => (
                        <span key={`${file.name}-${index}`} className="badge bg-dark border border-secondary text-white">
                          <i className={`fa-solid ${file.type.startsWith("video/") ? "fa-video" : "fa-image"} me-1`}></i>{file.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="modal-footer" style={{ borderTop: "1px solid #333" }}>
                  <button type="button" className="btn" style={{ background: "#333", color: "#fff" }} onClick={() => setComplaintOrder(null)}>Hủy</button>
                  <button type="submit" className="btn btn-danger" disabled={submittingComplaint}>{submittingComplaint ? "Đang gửi..." : "Gửi khiếu nại"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {reviewOrder && (
          <div className="modal d-block" tabIndex="-1" style={{ background: "rgba(0,0,0,.85)" }}>
            <div className="modal-dialog modal-dialog-centered">
              <form className="modal-content rounded-4" style={{ background: "#1a1a1a", border: "1px solid #333", color: "#fff" }} onSubmit={submitReview}>
                <div className="modal-header" style={{ borderBottom: "1px solid #333" }}>
                  <h5 className="modal-title text-white">Đánh giá đơn #{reviewOrder.id || reviewOrder}</h5>
                  <button type="button" className="btn-close btn-close-white" onClick={() => setReviewOrder(null)}></button>
                </div>
                <div className="modal-body">
                  <label className="form-label text-muted">Sản phẩm</label>
                  <select className="form-select mb-3" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} value={reviewProductId || ""} onChange={(event) => setReviewProductId(Number(event.target.value))}>
                    {(reviewOrder.items || []).map((item, index) => {
                      const productId = item.sourceProductId || item.product?.id;
                      return <option key={productId || index} value={productId}>{item.productNameSnapshot || item.product?.productName || "Sản phẩm"}</option>;
                    })}
                  </select>
                  <label className="form-label text-muted">Đánh giá</label>
                  <select className="form-select mb-3" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))}>
                    {[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} sao</option>)}
                  </select>
                  <label className="form-label text-muted">Bình luận</label>
                  <textarea className="form-control mb-3" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} rows="4" value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} required />
                  <input type="file" className="form-control" style={{ background: "#111", border: "1px solid #333", color: "#fff" }} accept="image/*" onChange={handleImageUpload} />
                </div>
                <div className="modal-footer" style={{ borderTop: "1px solid #333" }}>
                  <button type="button" className="btn" style={{ background: "#333", color: "#fff" }} onClick={() => setReviewOrder(null)}>Hủy</button>
                  <button type="submit" className="btn btn-danger" disabled={submittingReview}>{submittingReview ? "Đang gửi..." : "Gửi đánh giá"}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}

function TrackingBar({ order, currentIndex }) {
  if (order.status === "PAYMENT_FAILED") {
    return (
      <div className="rounded-3 p-3" style={{ background: "#181818", border: "1px solid #3a1f1f" }}>
        <div className="d-flex align-items-center gap-3">
          <span className="rounded-circle d-inline-flex align-items-center justify-content-center" style={{ width: 42, height: 42, background: "#3a1212", color: "#f87171" }}>
            <i className="fa-solid fa-circle-xmark"></i>
          </span>
          <div>
            <div className="fw-bold text-white">Thanh toán không thành công</div>
            <small className="text-muted">Đơn hàng này vẫn được giữ. Bạn có thể bấm Thanh toán lại để trả tiền cho đúng đơn này.</small>
          </div>
        </div>
      </div>
    );
  }

  if (order.status === "PAYMENT_PENDING") {
    return (
      <div className="rounded-3 p-3" style={{ background: "#181818", border: "1px solid #2b2b2b" }}>
        <div className="d-flex align-items-center gap-3">
          <span className="rounded-circle d-inline-flex align-items-center justify-content-center" style={{ width: 42, height: 42, background: "#3b2505", color: "#f59e0b" }}>
            <i className="fa-solid fa-credit-card"></i>
          </span>
          <div>
            <div className="fw-bold text-white">Chờ thanh toán</div>
            <small className="text-muted">Đơn hàng đã được giữ, shop sẽ xác nhận sau khi thanh toán thành công.</small>
          </div>
        </div>
      </div>
    );
  }

  if (terminalStatuses.has(order.status)) {
    return (
      <div className="rounded-3 p-3" style={{ background: "#181818", border: "1px solid #2b2b2b" }}>
        <div className="d-flex align-items-center gap-3">
          <span className="rounded-circle d-inline-flex align-items-center justify-content-center" style={{ width: 42, height: 42, background: "#333", color: "#fff" }}>
            <i className="fa-solid fa-ban"></i>
          </span>
          <div>
            <div className="fw-bold text-white">{STATUS_TEXT[order.status] || order.status}</div>
            <small className="text-muted">{order.cancellationReason || "Đơn hàng đã kết thúc ngoài luồng giao hàng."}</small>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="order-track-grid">
      {TRACKING_STEPS.map((step, index) => {
        const done = index <= currentIndex;
        return (
          <div className="order-track-step" key={step.key}>
            <span className="order-track-dot" style={{ background: done ? "#FF6B00" : "#2b2b2b", color: done ? "#fff" : "#adb5bd", borderColor: done ? "#FF6B00" : "#3a3a3a" }}>
              <i className={`fa-solid ${step.icon}`}></i>
            </span>
            <strong style={{ color: done ? "#fff" : "#adb5bd" }}>{step.label}</strong>
          </div>
        );
      })}
    </div>
  );
}

function OrderDetailModal({ order, money, dateTime, orderCode, statusText, currentStepIndex, getItemImage, getProduct, onClose, renderActions, paymentStatusText }) {
  const history = order.statusHistory || [];

  return (
    <div className="modal d-block" tabIndex="-1" style={{ background: "rgba(0,0,0,.88)" }}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content" style={{ background: "#101010", color: "#fff", border: "1px solid #2a2a2a", borderRadius: 8 }}>
          <div className="modal-header" style={{ borderBottom: "1px solid #252525" }}>
            <div>
              <h4 className="modal-title fw-bold text-white">{orderCode(order)}</h4>
              <small className="text-muted">Đặt lúc {dateTime(order.createdAt || order.orderedDate)}</small>
            </div>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body p-0">
            <div className="p-4" style={{ borderBottom: "1px solid #252525" }}>
              <TrackingBar order={order} currentIndex={currentStepIndex} />
            </div>

            <div className="row g-0">
              <div className="col-lg-8 p-4" style={{ borderRight: "1px solid #252525" }}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0 text-white">Sản phẩm trong đơn</h5>
                  <span className="badge bg-danger">{statusText[order.status] || order.status}</span>
                </div>
                <div className="d-flex flex-column gap-3">
                  {(order.items || []).map((item, index) => {
                    const product = getProduct(item);
                    return (
                      <div className="d-flex gap-3 rounded-3 p-3" style={{ background: "#181818", border: "1px solid #2b2b2b" }} key={item.id || index}>
                        <img src={getItemImage(item)} alt={item.productNameSnapshot || "Sản phẩm"} style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 8 }} />
                        <div className="flex-grow-1">
                          <div className="d-flex flex-wrap justify-content-between gap-2">
                            <div>
                              <h6 className="fw-bold mb-1 text-white">{item.productNameSnapshot || product?.productName || "Sản phẩm"}</h6>
                              <small className="text-muted">Mã SP {item.sku || "-"} | Kích cỡ {item.size || "Tiêu chuẩn"}{item.color ? ` | Màu ${item.color}` : ""}</small>
                            </div>
                            <div className="text-end">
                              <div className="fw-bold text-white">{money(item.subTotal || Number(item.unitPrice || 0) * Number(item.quantity || 1))}</div>
                              <small className="text-muted">{money(item.unitPrice)} x {item.quantity}</small>
                            </div>
                          </div>
                          {product?.discription && <p className="small text-muted mt-2 mb-0">{product.discription}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="col-lg-4 p-4">
                <h5 className="mb-3 text-white">Thông tin giao hàng</h5>
                <InfoLine icon="fa-user" label="Người nhận" value={order.recipientName || "-"} />
                <InfoLine icon="fa-phone" label="Điện thoại" value={order.phone || "-"} />
                <InfoLine icon="fa-location-dot" label="Địa chỉ" value={`${order.deliveryAddress || "-"}${order.district ? `, ${order.district}` : ""}`} />
                <InfoLine icon="fa-store" label="Cửa hàng xử lý" value={order.store || "-"} />
                <InfoLine icon="fa-truck-fast" label="Vận chuyển" value={order.shippingMethod || "-"} />
                <InfoLine icon="fa-credit-card" label="Thanh toán" value={`${order.paymentMethod || "COD"} | ${paymentStatusText(order)}`} />
                {order.paymentStatus === "FAILED" && (
                  <div className="alert alert-danger py-2 small border-0">
                    Thanh toán chưa thành công. Bạn có thể bấm Thanh toán lại để mở lại cổng MoMo.
                  </div>
                )}
                {order.paymentStatus === "PENDING" && order.paymentMethod === "MOMO" && (
                  <div className="alert alert-warning py-2 small border-0">
                    Đơn đang chờ thanh toán MoMo. Shop sẽ xử lý sau khi giao dịch hoàn tất.
                  </div>
                )}

                <div className="rounded-3 p-3 mt-4" style={{ background: "#181818", border: "1px solid #2b2b2b" }}>
                  <div className="d-flex justify-content-between mb-2"><span className="text-muted">Tạm tính</span><strong className="text-white">{money(order.subtotal || order.totalAmount || order.totalPrice)}</strong></div>
                  <div className="d-flex justify-content-between mb-2"><span className="text-muted">Vận chuyển</span><strong className="text-white">{money(order.shippingFee)}</strong></div>
                  <div className="d-flex justify-content-between mb-2"><span className="text-muted">Giảm giá</span><strong style={{ color: "#5ee084" }}>-{money(order.discount || order.discountAmount)}</strong></div>
                  {order.voucherCode && <div className="small text-muted mb-2">Voucher: {order.voucherCode}</div>}
                  <div className="d-flex justify-content-between pt-3 mt-2" style={{ borderTop: "1px solid #333" }}><span className="fw-bold text-white">Tổng cộng</span><strong style={{ color: "#FF6B00" }}>{money(order.total || order.totalAmount || order.totalPrice)}</strong></div>
                </div>

                <h5 className="mt-4 mb-3 text-white">Đường đi đơn hàng</h5>
                <div className="order-history-list">
                  {history.length ? history.map((item) => (
                    <div className="order-history-row" key={item.id || `${item.status}-${item.changedAt}`}>
                      <span></span>
                      <div>
                        <strong className="text-white">{statusText[item.status] || item.status}</strong>
                        <small className="text-muted">{dateTime(item.changedAt)} | {item.changedBy}</small>
                        {item.reason && <p className="text-muted mt-1 mb-0">{item.reason}</p>}
                      </div>
                    </div>
                  )) : <div className="text-muted small">Chưa có lịch sử trạng thái.</div>}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer justify-content-between" style={{ borderTop: "1px solid #252525" }}>
            <small className="text-muted">Cần hỗ trợ? Gửi khiếu nại hoặc liên hệ bộ phận chăm sóc khách hàng.</small>
            {renderActions(order, true)}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoLine({ icon, label, value }) {
  return (
    <div className="d-flex gap-3 mb-3">
      <span className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 36, height: 36, background: "#181818", border: "1px solid #2b2b2b", color: "#FF6B00" }}>
        <i className={`fa-solid ${icon}`}></i>
      </span>
      <div>
        <div className="small text-muted">{label}</div>
        <div className="fw-semibold text-white">{value}</div>
      </div>
    </div>
  );
}

export default OrderHistoryPage;
