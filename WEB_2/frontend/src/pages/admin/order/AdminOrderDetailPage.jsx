import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import {
  getAllOrders,
  removeOrderItemAdmin,
  updateOrderStatus,
} from "../../../services/orderService";
import { createNotification } from "../../../services/authService";
import { getAdminProducts, getProducts } from "../../../services/productService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const ORDER_STATUSES = [
  { value: "PAYMENT_PENDING", label: "Chờ thanh toán", tone: "#f97316" },
  { value: "PAYMENT_FAILED", label: "Thanh toán không thành công", tone: "#ef4444" },
  { value: "PENDING_CONFIRMATION", label: "Chờ xác nhận", tone: "#f59e0b" },
  { value: "PREPARING", label: "Đang chuẩn bị", tone: "#38bdf8" },
  { value: "COMPLETED", label: "Hoàn thành", tone: "#22c55e" },
  { value: "REJECTED", label: "Từ chối", tone: "#ef4444" },
  { value: "PENDING_USER_DECISION", label: "Chờ khách phản hồi", tone: "#f97316" },
  { value: "RETURN_REQUESTED", label: "Yêu cầu trả hàng", tone: "#fb7185" },
  { value: "REFUNDED", label: "Đã hoàn tiền", tone: "#14b8a6" },
  { value: "PENDING", label: "Chờ xác nhận", tone: "#f59e0b" },
  { value: "CONFIRMED", label: "Đã xác nhận", tone: "#38bdf8" },
  { value: "SHIPPING", label: "Đang giao", tone: "#a78bfa" },
  { value: "DELIVERED", label: "Đã giao", tone: "#22c55e" },
  { value: "CANCELLED", label: "Đã hủy", tone: "#ef4444" },
];

const PAYMENT_TEXT = {
  COD: "Thanh toán khi nhận hàng",
  MOMO: "Ví điện tử MoMo",
  VNPAY: "VNPAY",
  BANK_TRANSFER: "Chuyển khoản",
};

const PAYMENT_STATUS_TEXT = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  UNPAID: "Chưa thanh toán",
};

const MONEY_FORMATTER = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const API_BASE_URL = "http://localhost:8900";
const PLACEHOLDER_IMAGE = "https://placehold.co/160x160/111111/FF6B00?text=San+pham";

const normalizeId = (value) => {
  if (value && typeof value === "object") return value.$oid || value.id || value._id || "";
  return value || "";
};

const money = (value = 0) => MONEY_FORMATTER.format(Number(value) || 0);

const getStatusMeta = (status) =>
  ORDER_STATUSES.find((item) => item.value === status) || {
    value: status,
    label: status || "Không rõ",
    tone: "#94a3b8",
  };

const getOrderItems = (order) =>
  Array.isArray(order?.items) ? order.items : Array.isArray(order?.orderItems) ? order.orderItems : [];

const getOrderId = (order) => normalizeId(order?.id) || normalizeId(order?._id);
const getOrderCode = (order) => order?.orderCode || getOrderId(order);
const getOrderTotal = (order) => Number(order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0);
const getOrderDiscount = (order) => Number(order?.discountAmount ?? order?.discount ?? 0);

const getCustomerName = (order) =>
  order?.customerName || order?.recipientName || order?.user?.name || order?.user?.userName || order?.userName || "Khách vãng lai";

const getCustomerEmail = (order) =>
  order?.email || order?.customerEmail || order?.user?.email || order?.user?.userDetails?.email || "";

const getShippingAddress = (order) =>
  order?.shippingAddress || order?.deliveryAddress || order?.address || "";

const getOrderDate = (order) => order?.createdAt || order?.orderedDate || order?.orderDate || "";

const getItemProductId = (item) =>
  normalizeId(item?.productId) || normalizeId(item?.sourceProductId) || normalizeId(item?.product?.id) || normalizeId(item?.product?.productId) || normalizeId(item?.product?._id);

const getItemName = (item) =>
  item?.productNameSnapshot || item?.productName || item?.name || item?.product?.productName || item?.product?.name || "Sản phẩm";

const getItemSku = (item) => item?.sku || item?.product?.sku || "Chưa có mã";
const getItemQuantity = (item) => Number(item?.quantity ?? item?.qty ?? 1);

const getItemPrice = (item) =>
  Number(item?.price ?? item?.unitPrice ?? item?.product?.price ?? Number(item?.subTotal ?? item?.subtotal ?? 0) / Math.max(1, getItemQuantity(item)) ?? 0);

const getItemTotal = (item) =>
  Number(item?.totalPrice ?? item?.subTotal ?? item?.subtotal ?? getItemPrice(item) * getItemQuantity(item));

const getItemOptionText = (item) => {
  const options = [item?.size && `Size ${item.size}`, item?.color && `Màu ${item.color}`, item?.variantName].filter(Boolean);
  return options.join(" / ");
};

const normalizeImageUrl = (url) => {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (!trimmed) return "";
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith("data:")) return trimmed;
  if (trimmed.startsWith("/")) return `${API_BASE_URL}${trimmed}`;
  return `${API_BASE_URL}/${trimmed}`;
};

const firstImageFromList = (list) => {
  if (!Array.isArray(list) || list.length === 0) return "";
  const first = list.find(Boolean);
  return typeof first === "string" ? first : first?.imageUrl || first?.url || "";
};

const normalizeOrderForAdmin = (order) => {
  const items = getOrderItems(order).map((item) => {
    const itemTotal = getItemTotal(item);
    const imageUrl =
      item?.imageUrl || item?.productImageUrl || firstImageFromList(item?.imageUrls) || firstImageFromList(item?.images) || item?.product?.imageUrl || firstImageFromList(item?.product?.imageUrls) || firstImageFromList(item?.product?.images) || "";

    return {
      ...item,
      productName: getItemName(item),
      imageUrl,
      productImageUrl: item?.productImageUrl || imageUrl,
      unitPrice: item?.unitPrice ?? getItemPrice(item),
      subtotal: item?.subtotal ?? item?.subTotal ?? itemTotal,
      totalPrice: item?.totalPrice ?? itemTotal,
    };
  });

  return {
    ...order,
    items,
    totalAmount: getOrderTotal(order),
    discountAmount: getOrderDiscount(order),
    customerName: getCustomerName(order),
    email: getCustomerEmail(order),
    shippingAddress: getShippingAddress(order),
    address: getShippingAddress(order),
    createdAt: getOrderDate(order),
  };
};

function StatusBadge({ status }) {
  const meta = getStatusMeta(status);
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 8, border: `1px solid ${meta.tone}55`,
        background: `${meta.tone}18`, color: meta.tone, borderRadius: 999, padding: "6px 10px",
        fontSize: 12, fontWeight: 800, whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: meta.tone, boxShadow: `0 0 12px ${meta.tone}` }} />
      {meta.label}
    </span>
  );
}

function AdminOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updateStatusTo, setUpdateStatusTo] = useState("");
  const [products, setProducts] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (location.state?.order) {
        setOrder(normalizeOrderForAdmin(location.state.order));
        setUpdateStatusTo(location.state.order.status || "PENDING");
      } else {
        const res = await getAllOrders();
        const found = (Array.isArray(res.data) ? res.data : []).map(normalizeOrderForAdmin).find(o => String(getOrderId(o)) === String(id) || String(getOrderCode(o)) === String(id));
        if (found) {
          setOrder(found);
          setUpdateStatusTo(found.status || "PENDING");
        } else {
          showToast("Không tìm thấy đơn hàng", "error");
          navigate("/admin/orders");
        }
      }
      
      let productRes;
      try { productRes = await getAdminProducts(); } catch { productRes = await getProducts(); }
      const pData = productRes?.data || productRes || [];
      setProducts(Array.isArray(pData) ? pData : pData.content || []);
    } catch (error) {
      showToast("Lỗi tải chi tiết đơn hàng", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id, location.state, navigate]);

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((product) => {
      const pId = normalizeId(product?.id) || normalizeId(product?._id);
      if (pId) map.set(String(pId), product);
    });
    return map;
  }, [products]);

  const getItemImage = (item) => {
    const productId = String(getItemProductId(item));
    const product = productMap.get(productId);
    const rawUrl =
      item?.productImageUrl || item?.imageUrl || firstImageFromList(item?.imageUrls) || firstImageFromList(item?.images) || item?.thumbnail || item?.product?.imageUrl || firstImageFromList(item?.product?.imageUrls) || firstImageFromList(item?.product?.images) || item?.product?.thumbnail || product?.imageUrl || firstImageFromList(product?.imageUrls) || firstImageFromList(product?.images) || product?.thumbnail;
    return normalizeImageUrl(rawUrl) || PLACEHOLDER_IMAGE;
  };

  const handleUpdateStatus = async () => {
    if (!updateStatusTo || !order) return;
    const orderId = getOrderId(order);
    if (order?.paymentMethod === "MOMO" && order?.paymentStatus !== "PAID" && !["CANCELLED", "REJECTED", "PAYMENT_PENDING", "PAYMENT_FAILED"].includes(updateStatusTo)) {
      showToast("Đơn MoMo chưa thanh toán thành công, chưa thể xác nhận xử lý.", "error");
      return;
    }
    try {
      await updateOrderStatus(orderId, updateStatusTo);
      showToast("Đã cập nhật trạng thái đơn hàng.", "success");
      // Cập nhật local state
      setOrder({...order, status: updateStatusTo});
    } catch (err) {
      showToast("Cập nhật trạng thái thất bại.", "error");
    }
  };

  const handleRemoveItem = async (item) => {
    const reason = window.prompt(`Nhập lý do xóa sản phẩm "${getItemName(item)}" khỏi đơn hàng:`, "Sản phẩm không còn khả dụng");
    if (!reason) return;

    const orderId = getOrderId(order);
    const orderCode = getOrderCode(order);
    const itemId = normalizeId(item?.id) || normalizeId(item?._id);

    try {
      await removeOrderItemAdmin(orderId, itemId, reason);
      if (order?.user?.id || order?.userId) {
        await createNotification({
          userId: order?.user?.id || order?.userId,
          title: "Đơn hàng đã được cập nhật",
          message: `Quản trị viên đã xóa "${getItemName(item)}" khỏi đơn ${orderCode}. Lý do: ${reason}`,
          type: "ORDER",
          link: `/orders/${orderId}`,
        });
      }
      showToast("Đã xóa sản phẩm khỏi đơn hàng.", "success");
      loadData(); // Tải lại để lấy lại thông tin total/items từ DB nếu có
    } catch (err) {
      showToast("Không thể xóa sản phẩm khỏi đơn hàng.", "error");
    }
  };

  const handlePrintInvoice = () => {
    if(!order) return;
    const items = getOrderItems(order);
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Hóa đơn ${getOrderCode(order)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 28px; color: #111; }
            h1 { margin-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background: #f4f4f4; }
            .right { text-align: right; }
          </style>
        </head>
        <body>
          <h1>Hóa đơn đơn hàng</h1>
          <p><strong>Mã đơn:</strong> ${getOrderCode(order)}</p>
          <p><strong>Khách hàng:</strong> ${order?.customerName || order?.user?.name || ""}</p>
          <p><strong>Địa chỉ:</strong> ${order?.shippingAddress || order?.address || ""}</p>
          <table>
            <thead>
              <tr><th>Sản phẩm</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr>
            </thead>
            <tbody>
              ${items.map((item) => `<tr><td>${getItemName(item)}</td><td>${getItemQuantity(item)}</td><td>${money(getItemPrice(item))}</td><td>${money(getItemTotal(item))}</td></tr>`).join("")}
            </tbody>
          </table>
          <h2 class="right">Tổng tiền: ${money(order?.totalAmount)}</h2>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  if (loading || !order) {
    return <AdminLayout><div className="text-center mt-5"><div className="spinner-border text-primary" /></div></AdminLayout>;
  }

  const items = getOrderItems(order);
  const orderCode = getOrderCode(order);
  const createdAt = order?.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "Chưa có ngày tạo";
  const shippingFee = Number(order?.shippingFee || 0);
  const discount = Number(order?.discountAmount || order?.discount || 0);
  const subtotal = items.reduce((sum, item) => sum + getItemTotal(item), 0);

  return (
    <AdminLayout>
      <div className="adm-page-header mb-4">
        <div className="adm-page-eyebrow">Chi tiết đơn hàng</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)} style={{ padding: "6px 10px" }}>
              <i className="fa-solid fa-arrow-left"></i>
            </button>
            <h1 className="adm-page-title m-0">#{orderCode}</h1>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <StatusBadge status={order?.status} />
            <span style={{ color: "#94a3b8" }}>{createdAt}</span>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 320px", gap: "1.25rem", alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            <section className="adm-panel p-3" style={{ display: "grid", gap: 8 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, fontWeight: 800 }}>Khách hàng</div>
              <strong style={{ color: "#fff" }}>{order?.customerName || order?.user?.name || "Khách vãng lai"}</strong>
              <span style={{ color: "#cbd5e1" }}>{order?.phone || order?.customerPhone || "Chưa có số điện thoại"}</span>
              <span style={{ color: "#cbd5e1" }}>{order?.email || order?.user?.email || "Chưa có email"}</span>
            </section>

            <section className="adm-panel p-3" style={{ display: "grid", gap: 8 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, fontWeight: 800 }}>Giao hàng</div>
              <strong style={{ color: "#fff" }}>{order?.shippingAddress || order?.address || "Chưa có địa chỉ"}</strong>
              <span style={{ color: "#cbd5e1" }}>{order?.shippingMethod || "Giao hàng tiêu chuẩn"}</span>
              <span style={{ color: "#cbd5e1" }}>Phí giao hàng: {money(shippingFee)}</span>
            </section>

            <section className="adm-panel p-3" style={{ display: "grid", gap: 8 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, fontWeight: 800 }}>Thanh toán</div>
              <strong style={{ color: "#fff" }}>{PAYMENT_TEXT[order?.paymentMethod] || order?.paymentMethod || "Chưa rõ"}</strong>
              <span style={{ color: "#cbd5e1" }}>{PAYMENT_STATUS_TEXT[order?.paymentStatus] || order?.paymentStatus || "Chờ thanh toán"}</span>
              {order?.paymentMethod === "MOMO" && order?.paymentStatus !== "PAID" && (
                <span style={{ color: "#fbbf24" }}>Chưa thể xác nhận đơn cho đến khi MoMo báo thành công.</span>
              )}
              <span style={{ color: "#cbd5e1" }}>Giảm giá: {money(discount)}</span>
            </section>
          </div>

          <div className="adm-panel" style={{ overflow: "hidden" }}>
            <div style={{ padding: "16px 18px", borderBottom: "1px solid #292929", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "#fff" }}>Sản phẩm trong đơn</h3>
              <span style={{ color: "#94a3b8" }}>{items.length} sản phẩm</span>
            </div>

            <div style={{ display: "grid" }}>
              {items.length === 0 ? (
                <div style={{ padding: 18, color: "#94a3b8" }}>Đơn hàng chưa có sản phẩm.</div>
              ) : (
                items.map((item, index) => {
                  const image = getItemImage(item);
                  const itemId = normalizeId(item?.id) || normalizeId(item?._id) || index;

                  return (
                    <div key={`${itemId}-${index}`} style={{ display: "grid", gridTemplateColumns: "86px minmax(0, 1fr) 140px 110px", gap: 14, padding: 16, borderTop: index === 0 ? "none" : "1px solid #292929", alignItems: "center" }}>
                      <img src={image} alt={getItemName(item)} style={{ width: 86, height: 86, borderRadius: 8, objectFit: "cover", background: "#0a0a0a", border: "1px solid #333" }} onError={(event) => { event.currentTarget.src = PLACEHOLDER_IMAGE; }} />

                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 900, color: "#fff" }}>{getItemName(item)}</div>
                        <div style={{ color: "#94a3b8", marginTop: 5 }}>{getItemSku(item)}</div>
                        {getItemOptionText(item) && <div style={{ color: "#cbd5e1", marginTop: 8 }}>{getItemOptionText(item)}</div>}
                      </div>

                      <div>
                        <div style={{ color: "#94a3b8", fontSize: 12 }}>Số lượng</div>
                        <strong style={{ color: "#fff" }}>{getItemQuantity(item)}</strong>
                        <div style={{ color: "#94a3b8", marginTop: 8 }}>{money(getItemPrice(item))}</div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 900, color: "#fff" }}>{money(getItemTotal(item))}</div>
                        <button type="button" onClick={() => handleRemoveItem(item)} className="adm-btn adm-btn--sm" style={{ marginTop: 10, color: "#fecaca", borderColor: "#ef444466", background: "transparent" }}>Xóa</button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <aside className="adm-panel" style={{ padding: 18, position: "sticky", top: "1rem" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 18, color: "#fff" }}>Xử lý đơn hàng</h3>

          <label style={{ display: "block", color: "#94a3b8", marginBottom: 8 }}>Trạng thái mới</label>
          <select value={updateStatusTo} onChange={(event) => setUpdateStatusTo(event.target.value)} className="adm-input adm-select" style={{ marginBottom: 12 }}>
            {ORDER_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>

          <button type="button" onClick={handleUpdateStatus} className="adm-btn adm-btn--primary w-100">
            Cập nhật trạng thái
          </button>

          <div style={{ height: 1, background: "#2a2a2a", margin: "18px 0" }} />

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, color: "#cbd5e1", fontSize: 14 }}>
            <span>Tạm tính</span><span>{money(subtotal)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, color: "#cbd5e1", fontSize: 14 }}>
            <span>Phí giao hàng</span><span>{money(shippingFee)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, color: "#cbd5e1", fontSize: 14 }}>
            <span>Giảm giá</span><span>-{money(discount)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, color: "#fff", fontWeight: 900, fontSize: 18 }}>
            <span>Tổng thanh toán</span><span>{money(order?.totalAmount)}</span>
          </div>

          <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
            <button type="button" onClick={handlePrintInvoice} className="adm-btn" style={{ background: "#191919", border: "1px solid #3a3a3a", color: "#fff" }}>
              <i className="fa-solid fa-print"></i> In hóa đơn
            </button>
          </div>
        </aside>
      </div>
    </AdminLayout>
  );
}

export default AdminOrderDetailPage;
