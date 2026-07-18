import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { createVoucherApi, deleteVoucherApi, fetchVouchers, updateVoucherApi } from "../../../services/commerceService";
import { showToast } from "../../../services/shopConfigService";
import { compareText, matchesAnyField, toNumber } from "../../../utils/adminSearch";
import "../../../styles/AdminStyles.css";

const EMPTY = { code: "", title: "", type: "PERCENT", value: "", minOrder: 0, maxDiscount: 0, startsAt: "", expiresAt: "", usageLimit: "", perUserLimit: 1, budget: "", audience: "ALL", active: true };
const TYPE_LABEL = { PERCENT: "Phần trăm", FIXED: "Số tiền", FREE_SHIPPING: "Miễn phí giao" };
const AUDIENCE_LABEL = { ALL: "Tất cả", NEW_CUSTOMER: "Khách mới", MEMBER: "Thành viên", BIRTHDAY: "Sinh nhật" };

function AdminVoucherPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [currentTime] = useState(Date.now);

  const load = () => fetchVouchers(true).then((response) => setItems(response.data || [])).catch(() => showToast("Không tải được voucher", "error"));

  useEffect(() => {
    load();
  }, []);

  const filteredItems = useMemo(() => {
    const result = items.filter((voucher) => {
      const expiresTime = voucher.expiresAt ? new Date(voucher.expiresAt).getTime() : null;
      const usedCount = toNumber(voucher.usedCount);
      const usageLimit = voucher.usageLimit == null ? Infinity : toNumber(voucher.usageLimit, Infinity);
      const isExpired = expiresTime != null && expiresTime < currentTime;
      const isUsedUp = usedCount >= usageLimit;
      const status = !voucher.active ? "INACTIVE" : isExpired ? "EXPIRED" : isUsedUp ? "USED_UP" : "ACTIVE";
      const matchesSearch = matchesAnyField(voucher, searchTerm, [
        (item) => item.id,
        (item) => item.code,
        (item) => item.title,
        (item) => item.audience,
        (item) => item.type,
      ]);
      const matchesType = typeFilter === "ALL" || voucher.type === typeFilter;
      const matchesStatus = statusFilter === "ALL" || status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });

    return [...result].sort((left, right) => {
      if (sortBy === "code") return compareText(left.code, right.code);
      if (sortBy === "usedDesc") return toNumber(right.usedCount) - toNumber(left.usedCount);
      if (sortBy === "expiresSoon") return new Date(left.expiresAt || "2999-12-31") - new Date(right.expiresAt || "2999-12-31");
      return toNumber(right.id) - toNumber(left.id);
    });
  }, [items, searchTerm, typeFilter, statusFilter, sortBy, currentTime]);

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Khuyến mãi</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Quản lý voucher</h1>
            <p className="adm-page-subtitle">Kiểm soát mã giảm giá, lượt dùng, ngân sách và đối tượng áp dụng.</p>
          </div>
          <button className="adm-btn adm-btn--primary" onClick={() => navigate("/admin/vouchers/create")}>
            <i className="fa-solid fa-plus"></i> Tạo voucher
          </button>
        </div>
      </div>

      <div className="adm-toolbar" style={{ marginBottom: "1.25rem" }}>
        <div className="adm-search" style={{ maxWidth: 340 }}>
          <i className="fa-solid fa-magnifying-glass"></i>
          <input placeholder="Mã, tên chương trình, đối tượng..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
        </div>
        <select className="adm-select" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="ALL">Tất cả loại</option>
          {Object.entries(TYPE_LABEL).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>
        <select className="adm-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang chạy</option>
          <option value="INACTIVE">Tạm tắt</option>
          <option value="EXPIRED">Hết hạn</option>
          <option value="USED_UP">Hết lượt</option>
        </select>
        <select className="adm-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
          <option value="newest">Mới nhất</option>
          <option value="code">Mã A-Z</option>
          <option value="usedDesc">Dùng nhiều</option>
          <option value="expiresSoon">Sắp hết hạn</option>
        </select>
        <span className="adm-text-muted adm-fs-sm">{filteredItems.length}/{items.length} voucher</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.25rem" }}>
        <div>
          {filteredItems.length === 0 ? (
            <div className="adm-panel"><div className="adm-empty"><i className="fa-solid fa-ticket"></i><p>Không có voucher phù hợp.</p></div></div>
          ) : filteredItems.map((voucher) => {
            const expiresTime = voucher.expiresAt ? new Date(voucher.expiresAt).getTime() : null;
            const usedCount = toNumber(voucher.usedCount);
            const usageLimit = voucher.usageLimit == null ? Infinity : toNumber(voucher.usageLimit, Infinity);
            const isExpired = expiresTime != null && expiresTime < Date.now();
            const isUsedUp = usedCount >= usageLimit;
            const statusCls = !voucher.active ? "adm-badge--muted" : isExpired ? "adm-badge--rose" : isUsedUp ? "adm-badge--amber" : "adm-badge--emerald";
            const statusLabel = !voucher.active ? "Tạm tắt" : isExpired ? "Hết hạn" : isUsedUp ? "Hết lượt" : "Đang chạy";
            return (
              <div key={voucher.id} className="adm-panel" style={{ marginBottom: "1rem" }}>
                <div className="adm-panel-body">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                        <span className="adm-badge adm-badge--pink" style={{ fontFamily: "monospace", fontSize: "0.9rem", letterSpacing: "0.1em" }}>{voucher.code}</span>
                        <span className={`adm-badge ${statusCls}`}>{statusLabel}</span>
                        <span className="adm-badge adm-badge--violet">{TYPE_LABEL[voucher.type] || voucher.type}</span>
                      </div>
                      <div style={{ fontWeight: 700, color: "#fff", fontSize: "1rem", marginBottom: 4 }}>{voucher.title}</div>
                      <div style={{ fontSize: "0.82rem", color: "#64748b" }}>
                        Đã dùng: <span className="adm-text-amber" style={{ fontWeight: 700 }}>{voucher.usedCount || 0}</span>/{voucher.usageLimit || "∞"} · {AUDIENCE_LABEL[voucher.audience] || voucher.audience}
                        {voucher.expiresAt && ` · Hết hạn ${new Date(voucher.expiresAt).toLocaleDateString("vi-VN")}`}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="adm-btn adm-btn--indigo adm-btn--sm" onClick={() => navigate(`/admin/vouchers/${voucher.id}/edit`, { state: { voucher } })}><i className="fa-solid fa-pen"></i> Sửa</button>
                      <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={async() => { if(window.confirm("Xóa voucher?")){ await deleteVoucherApi(voucher.id); load(); } }}><i className="fa-solid fa-trash"></i> Xóa</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminVoucherPage;
