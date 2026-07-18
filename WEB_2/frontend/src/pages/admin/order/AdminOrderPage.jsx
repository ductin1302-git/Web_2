import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAllOrders,
} from "../../../services/orderService";
import { getAdminProducts, getProducts } from "../../../services/productService";
import AdminLayout from "../../../layouts/AdminLayout";
import { showToast } from "../../../services/shopConfigService";
import * as XLSX from "xlsx";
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
const PLACEHOLDER_IMAGE =
  "https://placehold.co/160x160/111111/FF6B00?text=San+pham";

const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return value.$oid || value.id || value._id || "";
  }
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
  Array.isArray(order?.items)
    ? order.items
    : Array.isArray(order?.orderItems)
      ? order.orderItems
      : [];

const getOrderId = (order) => normalizeId(order?.id) || normalizeId(order?._id);

const getOrderCode = (order) => order?.orderCode || getOrderId(order);

const getOrderTotal = (order) =>
  Number(order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0);

const getOrderDiscount = (order) =>
  Number(order?.discountAmount ?? order?.discount ?? 0);

const getCustomerName = (order) =>
  order?.customerName ||
  order?.recipientName ||
  order?.user?.name ||
  order?.user?.userName ||
  order?.userName ||
  "Khách vãng lai";

const getCustomerEmail = (order) =>
  order?.email ||
  order?.customerEmail ||
  order?.user?.email ||
  order?.user?.userDetails?.email ||
  "";

const getShippingAddress = (order) =>
  order?.shippingAddress ||
  order?.deliveryAddress ||
  order?.address ||
  "";

const getOrderDate = (order) => order?.createdAt || order?.orderedDate || order?.orderDate || "";

const formatOrderDate = (order) => {
  const value = getOrderDate(order);
  return value ? new Date(value).toLocaleString("vi-VN") : "Chưa có ngày";
};

const getItemProductId = (item) =>
  normalizeId(item?.productId) ||
  normalizeId(item?.sourceProductId) ||
  normalizeId(item?.product?.id) ||
  normalizeId(item?.product?.productId) ||
  normalizeId(item?.product?._id);

const getItemName = (item) =>
  item?.productNameSnapshot ||
  item?.productName ||
  item?.name ||
  item?.product?.productName ||
  item?.product?.name ||
  "Sản phẩm";

const getItemSku = (item) => item?.sku || item?.product?.sku || "Chưa có mã";

const getItemQuantity = (item) => Number(item?.quantity ?? item?.qty ?? 1);

const getItemPrice = (item) =>
  Number(
    item?.price ??
    item?.unitPrice ??
    item?.product?.price ??
    Number(item?.subTotal ?? item?.subtotal ?? 0) / Math.max(1, getItemQuantity(item)) ??
    0,
  );

const getItemTotal = (item) =>
  Number(item?.totalPrice ?? item?.subTotal ?? item?.subtotal ?? getItemPrice(item) * getItemQuantity(item));

const getItemOptionText = (item) => {
  const options = [
    item?.size && `Size ${item.size}`,
    item?.color && `Màu ${item.color}`,
    item?.variantName,
  ].filter(Boolean);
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
      item?.imageUrl ||
      item?.productImageUrl ||
      firstImageFromList(item?.imageUrls) ||
      firstImageFromList(item?.images) ||
      item?.product?.imageUrl ||
      firstImageFromList(item?.product?.imageUrls) ||
      firstImageFromList(item?.product?.images) ||
      "";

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
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        border: `1px solid ${meta.tone}55`,
        background: `${meta.tone}18`,
        color: meta.tone,
        borderRadius: 999,
        padding: "6px 10px",
        fontSize: 12,
        fontWeight: 800,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: meta.tone,
          boxShadow: `0 0 12px ${meta.tone}`,
        }}
      />
      {meta.label}
    </span>
  );
}

function AdminOrderPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState([]);

  const pageSize = 10;

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((product) => {
      const id = normalizeId(product?.id) || normalizeId(product?._id);
      if (id) map.set(String(id), product);
    });
    return map;
  }, [products]);

  const getItemImage = (item) => {
    const productId = String(getItemProductId(item));
    const product = productMap.get(productId);
    const rawUrl =
      item?.productImageUrl ||
      item?.imageUrl ||
      firstImageFromList(item?.imageUrls) ||
      firstImageFromList(item?.images) ||
      item?.thumbnail ||
      item?.product?.imageUrl ||
      firstImageFromList(item?.product?.imageUrls) ||
      firstImageFromList(item?.product?.images) ||
      item?.product?.thumbnail ||
      product?.imageUrl ||
      firstImageFromList(product?.imageUrls) ||
      firstImageFromList(product?.images) ||
      product?.thumbnail;

    return normalizeImageUrl(rawUrl) || PLACEHOLDER_IMAGE;
  };

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAllOrders();
      const nextOrders = (Array.isArray(res.data) ? res.data : []).map(normalizeOrderForAdmin);
      setOrders(nextOrders);
    } catch (err) {
      console.error("Load orders failed", err);
      setError("Không thể tải danh sách đơn hàng.");
      showToast("Không thể tải danh sách đơn hàng.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      await loadOrders();
      try {
        let productRes;
        try {
          productRes = await getAdminProducts();
        } catch {
          productRes = await getProducts();
        }
        if (!active) return;
        const data = productRes?.data || productRes || [];
        setProducts(Array.isArray(data) ? data : data.content || []);
      } catch (err) {
        console.warn("Load product catalog for order images failed", err);
      }
    };

    bootstrap();

    return () => {
      active = false;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return orders.filter((order) => {
      const orderCode = String(getOrderCode(order)).toLowerCase();
      const customerName = String(getCustomerName(order)).toLowerCase();
      const customerPhone = String(order?.phone || order?.customerPhone || "").toLowerCase();
      const matchKeyword =
        !keyword ||
        orderCode.includes(keyword) ||
        customerName.includes(keyword) ||
        customerPhone.includes(keyword);
      const matchStatus = statusFilter === "ALL" || order?.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const currentOrders = filteredOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const dashboardStats = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + getOrderTotal(order), 0);
    const pending = orders.filter((order) => ["PENDING", "PENDING_CONFIRMATION"].includes(order.status)).length;
    const delivered = orders.filter((order) => ["DELIVERED", "COMPLETED"].includes(order.status)).length;

    return [
      { label: "Tổng đơn", value: orders.length },
      { label: "Chờ xử lý", value: pending },
      { label: "Đã giao", value: delivered },
      { label: "Doanh thu", value: money(revenue) },
    ];
  }, [orders]);

  const handleOpenDetail = (order) => {
    navigate(`/admin/orders/${getOrderId(order) || getOrderCode(order)}`, { state: { order } });
  };

  const handleExportExcel = () => {
    const rows = filteredOrders.map((order) => ({
      "Mã đơn": getOrderCode(order),
      "Khách hàng": order?.customerName || order?.user?.name || "",
      "Số điện thoại": order?.phone || order?.customerPhone || "",
      "Địa chỉ": order?.shippingAddress || order?.address || "",
      "Trạng thái": getStatusMeta(order?.status).label,
      "Thanh toán": PAYMENT_TEXT[order?.paymentMethod] || order?.paymentMethod || "",
      "Tổng tiền": Number(order?.totalAmount || 0),
      "Ngày tạo": order?.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "",
    }));

    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Orders");
    XLSX.writeFile(book, "admin-orders.xlsx");
  };



  const renderOrderThumbs = (order) => {
    const items = getOrderItems(order);
    const visibleItems = items.slice(0, 4);
    const extraCount = Math.max(0, items.length - visibleItems.length);

    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 180 }}>
        {visibleItems.map((item, index) => (
          <img
            key={`${getItemProductId(item)}-${index}`}
            src={getItemImage(item)}
            alt={getItemName(item)}
            style={{
              width: 42,
              height: 42,
              borderRadius: 8,
              objectFit: "cover",
              border: "1px solid #333",
              background: "#111",
            }}
            onError={(event) => {
              event.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
          />
        ))}
        {visibleItems.length === 0 && (
          <span style={{ color: "#94a3b8", fontSize: 13 }}>Không có ảnh</span>
        )}
        {extraCount > 0 && (
          <span
            style={{
              width: 42,
              height: 42,
              borderRadius: 8,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #333",
              color: "#ddd",
              background: "#1f1f1f",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            +{extraCount}
          </span>
        )}
      </div>
    );
  };

  return (
    <AdminLayout>
      <div style={{ color: "#f8fafc" }}>
        <div className="adm-page-header">
          <div className="adm-page-eyebrow">Trung tâm đơn hàng</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h1 className="adm-page-title">Quản lý đơn hàng</h1>
              <p className="adm-page-subtitle">Theo dõi đơn hàng, hình ảnh sản phẩm và trạng thái xử lý trong một màn hình.</p>
            </div>
            <button type="button" onClick={handleExportExcel} className="adm-btn adm-btn--success">
              <i className="fa-solid fa-file-excel"></i> Xuất Excel
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 18 }}>
          {dashboardStats.map((stat, i) => {
            const colors = ["orange", "amber", "emerald", "indigo"];
            const icons = ["fa-receipt", "fa-clock", "fa-truck", "fa-coins"];
            const c = colors[i] || "indigo";
            return (
              <div key={stat.label} className={`adm-stat adm-stat--${c}`} style={{ cursor: "default" }}>
                <div className="adm-stat-orb" style={{ background: `var(--adm-${c})` }}></div>
                <div className={`adm-stat-icon adm-stat-icon--${c}`} style={{ marginBottom: 10 }}>
                  <i className={`fa-solid ${icons[i]}`}></i>
                </div>
                <div className="adm-stat-eyebrow">{stat.label}</div>
                <div className="adm-stat-value">{stat.value}</div>
              </div>
            );
          })}
        </div>

        <div className="adm-toolbar" style={{ marginBottom: 18 }}>
          <div className="adm-search" style={{ maxWidth: 380 }}>
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              value={searchTerm}
              onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }}
              placeholder="Tìm mã đơn, khách hàng, SĐT..."
            />
          </div>
          <select className="adm-select" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }}>
            <option value="ALL">Tất cả trạng thái</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
        </div>

        {error && (
          <div
            style={{
              border: "1px solid #ef444455",
              background: "#ef444414",
              color: "#fecaca",
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        <div className="adm-panel" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1120 }}>
            <thead>
              <tr style={{ background: "#1a1a1a", color: "#cbd5e1" }}>
                <th style={thStyle}>Mã đơn</th>
                <th style={thStyle}>Hình ảnh</th>
                <th style={thStyle}>Khách hàng</th>
                <th style={thStyle}>Sản phẩm</th>
                <th style={thStyle}>Tổng tiền</th>
                <th style={thStyle}>Trạng thái</th>
                <th style={thStyle}>Ngày tạo</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={emptyStyle}>
                    Đang tải đơn hàng...
                  </td>
                </tr>
              ) : currentOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} style={emptyStyle}>
                    Chưa có đơn hàng phù hợp.
                  </td>
                </tr>
              ) : (
                currentOrders.map((order) => {
                  const orderCode = getOrderCode(order);
                  const orderId = getOrderId(order) || orderCode;
                  const items = getOrderItems(order);

                  return (
                    <tr key={orderId} style={{ borderTop: "1px solid #262626" }}>
                      <td style={tdStyle}>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(order)}
                          style={{
                            border: "none",
                            padding: 0,
                            background: "transparent",
                            color: "#FF6B00",
                            fontWeight: 900,
                            cursor: "pointer",
                          }}
                        >
                          #{orderCode}
                        </button>
                      </td>
                      <td style={tdStyle}>
                        {renderOrderThumbs(order)}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 800 }}>
                          {order?.customerName || order?.user?.name || "Khách vãng lai"}
                        </div>
                        <div style={{ color: "#94a3b8", marginTop: 4 }}>
                          {order?.phone || order?.customerPhone || "Chưa có SĐT"}
                        </div>
                        <div style={{ color: "#64748b", marginTop: 4, maxWidth: 260 }}>
                          {order?.shippingAddress || order?.address || "Chưa có địa chỉ"}
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 800 }}>{items.length} sản phẩm</div>
                        <div style={{ color: "#94a3b8", marginTop: 4 }}>
                          {items
                            .slice(0, 2)
                            .map((item) => getItemName(item))
                            .join(", ") || "Chưa có sản phẩm"}
                          {items.length > 2 ? ` và ${items.length - 2} sản phẩm khác` : ""}
                        </div>
                      </td>
                      <td style={{ ...tdStyle, fontWeight: 900, color: "#f8fafc" }}>
                        {money(order?.totalAmount)}
                      </td>
                      <td style={tdStyle}>
                        <StatusBadge status={order?.status} />
                      </td>
                      <td style={tdStyle}>
                        {order?.createdAt
                          ? new Date(order.createdAt).toLocaleString("vi-VN")
                          : "Chưa có ngày"}
                      </td>
                      <td style={{ ...tdStyle, textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(order)}
                          style={secondaryButtonStyle}
                        >
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginTop: 16,
            color: "#94a3b8",
          }}
        >
          <span>
            Hiển thị {currentOrders.length} / {filteredOrders.length} đơn hàng
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              style={pagerButtonStyle(currentPage <= 1)}
            >
              Trước
            </button>
            <span>
              Trang {currentPage}/{totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              style={pagerButtonStyle(currentPage >= totalPages)}
            >
              Sau
            </button>
          </div>
        </div>
      </div>

    </AdminLayout>
  );
}

const thStyle = {
  padding: "14px 16px",
  textAlign: "left",
  fontSize: 12,
  letterSpacing: 0,
  textTransform: "uppercase",
};

const tdStyle = {
  padding: "16px",
  verticalAlign: "middle",
  color: "#e2e8f0",
  fontSize: 14,
};

const emptyStyle = {
  padding: 28,
  textAlign: "center",
  color: "#94a3b8",
};

const secondaryButtonStyle = {
  border: "1px solid #3a3a3a",
  borderRadius: 8,
  padding: "10px 13px",
  background: "#191919",
  color: "#fff",
  fontWeight: 800,
  cursor: "pointer",
};

const pagerButtonStyle = (disabled) => ({
  border: "1px solid #333",
  borderRadius: 8,
  padding: "8px 12px",
  background: disabled ? "#141414" : "#1f1f1f",
  color: disabled ? "#555" : "#fff",
  cursor: disabled ? "not-allowed" : "pointer",
});

export default AdminOrderPage;
