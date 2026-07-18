import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import UserLayout from "../../../layouts/UserLayout";
import { uploadComplaintMedia } from "../../../services/contentService";
import { getOrdersByUser } from "../../../services/orderService";
import { saveRecommendation } from "../../../services/recommendationService";
import { showToast } from "../../../services/shopConfigService";

function OrderReviewPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [file, setFile] = useState(null);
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

  useEffect(() => {
    const firstProductId = order?.items?.[0]?.sourceProductId || order?.items?.[0]?.product?.id || "";
    if (firstProductId && !productId) setProductId(String(firstProductId));
  }, [order, productId]);

  const getItemImage = (item) => item.productImageUrl || item.imageUrl || item.product?.imageUrl || "https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=600&auto=format&fit=crop";
  const selectedItem = (order?.items || []).find((item) => String(item.sourceProductId || item.product?.id) === String(productId));

  const submitReview = async (event) => {
    event.preventDefault();
    const userId = sessionStorage.getItem("userId");
    if (!userId || !productId) return showToast("Vui lòng chọn sản phẩm để đánh giá.", "error");
    if (order?.status !== "COMPLETED") return showToast("Chỉ đơn đã hoàn thành mới được đánh giá.", "error");
    setSubmitting(true);
    try {
      let imageUrl = "";
      if (file) {
        const response = await uploadComplaintMedia(file);
        imageUrl = response.data.url || "";
      }
      await saveRecommendation(userId, productId, rating, comment, imageUrl);
      showToast("Gửi đánh giá thành công!");
      navigate("/orders", { replace: true });
    } catch (error) {
      showToast(error.response?.data?.message || "Gửi đánh giá thất bại.", "error");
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
          <div className="alert alert-warning">Chỉ đơn đã hoàn thành mới được đánh giá.</div>
        ) : (
          <form className="rounded-3 overflow-hidden" style={{ background: "#111", border: "1px solid #2a2a2a", color: "#fff" }} onSubmit={submitReview}>
            <div className="p-4" style={{ borderBottom: "1px solid #252525" }}>
              <h3 className="fw-bold mb-1">Đánh giá đơn {order.orderCode || `#${order.id}`}</h3>
              <small className="text-muted">Chọn sản phẩm trong đơn để gửi nhận xét của bạn.</small>
            </div>
            <div className="p-4">
              <label className="form-label text-muted">Sản phẩm</label>
              <select className="form-select mb-3" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} value={productId} onChange={(event) => setProductId(event.target.value)}>
                {(order.items || []).map((item, index) => {
                  const id = item.sourceProductId || item.product?.id;
                  return <option key={id || index} value={id}>{item.productNameSnapshot || item.product?.productName || "Sản phẩm"}</option>;
                })}
              </select>

              {selectedItem && (
                <div className="d-flex gap-3 rounded-3 p-3 mb-4" style={{ background: "#181818", border: "1px solid #2b2b2b" }}>
                  <img src={getItemImage(selectedItem)} alt={selectedItem.productNameSnapshot || "Sản phẩm"} style={{ width: 86, height: 86, objectFit: "cover", borderRadius: 8 }} />
                  <div>
                    <div className="fw-bold text-white">{selectedItem.productNameSnapshot || selectedItem.product?.productName || "Sản phẩm"}</div>
                    <small className="text-muted">Mã {selectedItem.sku || "-"} | Kích cỡ {selectedItem.size || "Tiêu chuẩn"}</small>
                  </div>
                </div>
              )}

              <label className="form-label text-muted">Đánh giá</label>
              <select className="form-select mb-3" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                {[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} sao</option>)}
              </select>
              <label className="form-label text-muted">Bình luận</label>
              <textarea className="form-control mb-3" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} rows="5" value={comment} onChange={(event) => setComment(event.target.value)} required />
              <label className="form-label text-muted">Ảnh minh chứng</label>
              <input type="file" accept="image/*" className="form-control" style={{ background: "#0b0b0b", border: "1px solid #333", color: "#fff" }} onChange={(event) => setFile(event.target.files?.[0] || null)} />
            </div>
            <div className="p-4 d-flex justify-content-end gap-2" style={{ borderTop: "1px solid #252525" }}>
              <button type="button" className="btn btn-outline-light" onClick={() => navigate("/orders")}>Hủy</button>
              <button type="submit" className="btn btn-danger" disabled={submitting}>{submitting ? "Đang gửi..." : "Gửi đánh giá"}</button>
            </div>
          </form>
        )}
      </div>
    </UserLayout>
  );
}

export default OrderReviewPage;
