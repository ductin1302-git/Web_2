import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { deleteBannerApi, fetchBanners, saveBannerApi, uploadBannerApi } from "../../../services/commerceService";
import { showToast } from "../../../services/shopConfigService";
import { matchesAnyField, toNumber } from "../../../utils/adminSearch";
import "../../../styles/AdminStyles.css";

const EMPTY = { label: "", title: "", description: "", imageUrl: "", link: "/products", position: "PROMOTION", featured: false, active: true, sortOrder: 1, startsAt: "", endsAt: "" };
const positions = { HERO: "Slider đầu trang", PROMOTION: "Ưu đãi hot", NEW_PRODUCT: "Món mới", CONTENT: "Banner nội dung", PRODUCT_PAGE: "Trang sản phẩm" };

function AdminBannerPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [positionFilter, setPositionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentTime] = useState(Date.now);
  const load = () => fetchBanners(true).then((r) => setItems(r.data)).catch(() => showToast("Không tải được banner", "error"));
  useEffect(() => { load(); }, []);

  const filteredItems = useMemo(() => {
    const result = items.filter((banner) => {
      const startsTime = banner.startsAt ? new Date(banner.startsAt).getTime() : null;
      const endsTime = banner.endsAt ? new Date(banner.endsAt).getTime() : null;
      const live = banner.active !== false && (!startsTime || startsTime <= currentTime) && (!endsTime || endsTime >= currentTime);
      const matchesSearch = matchesAnyField(banner, searchTerm, [
        (item) => item.id,
        (item) => item.title,
        (item) => item.description,
        (item) => item.link,
        (item) => positions[item.position] || item.position,
      ]);
      const matchesPosition = positionFilter === "ALL" || banner.position === positionFilter;
      const matchesStatus = statusFilter === "ALL" || (statusFilter === "LIVE" ? live : !live);
      return matchesSearch && matchesPosition && matchesStatus;
    });
    return [...result].sort((left, right) => toNumber(left.sortOrder) - toNumber(right.sortOrder) || toNumber(right.id) - toNumber(left.id));
  }, [items, searchTerm, positionFilter, statusFilter, currentTime]);

  return <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Quản trị giao diện</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Quản lý banner</h1>
            <p className="adm-page-subtitle">Ảnh được tải lên máy chủ và hiển thị chung trên mọi thiết bị.</p>
          </div>
          <button className="adm-btn adm-btn--primary" onClick={() => navigate("/admin/banners/create")}><i className="fa-solid fa-plus"></i> Thêm banner</button>
        </div>
      </div>
      <div className="adm-toolbar" style={{ marginBottom: "1.25rem" }}>
        <div className="adm-search" style={{ maxWidth: 340 }}>
          <i className="fa-solid fa-magnifying-glass"></i>
          <input placeholder="Tiêu đề, mô tả, liên kết..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <select className="adm-select" value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)}>
          <option value="ALL">Tất cả vị trí</option>
          {Object.entries(positions).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
        <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">Tất cả trạng thái</option>
          <option value="LIVE">Đang hiển thị</option>
          <option value="OFF">Tạm tắt/hết hạn</option>
        </select>
        <span className="adm-text-muted adm-fs-sm">{filteredItems.length}/{items.length} banner</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.25rem" }}>
        <div className="col-12">{filteredItems.length === 0 ? <div className="adm-panel"><div className="adm-empty"><i className="fa-regular fa-image"></i><p>Không có banner phù hợp.</p></div></div> : filteredItems.map((banner) => <article className="adm-panel" style={{ padding: 12, marginBottom: 16, display: "flex", gap: 16 }} key={banner.id}>
          <div style={{ flexShrink: 0 }}><img src={banner.imageUrl} alt={banner.title} style={{ width: 140, height: 100, objectFit: "cover", borderRadius: 8 }} /></div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span className="adm-badge adm-badge--emerald">{positions[banner.position] || banner.position}</span>
              <span className="adm-text-dim" style={{ fontSize: "0.75rem", fontWeight: 700 }}>ƯU TIÊN {banner.sortOrder}</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: "#fff" }}>{banner.title}</div>
            <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "4px 0 0 0" }}>{banner.description}</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
            <button className="adm-btn adm-btn--indigo adm-btn--sm" onClick={() => navigate(`/admin/banners/${banner.id}/edit`, { state: { banner } })}><i className="fa-solid fa-pen"></i></button>
            <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={async () => { if(window.confirm("Xóa banner?")){ await deleteBannerApi(banner.id); load(); } }}><i className="fa-solid fa-trash"></i></button>
          </div>
        </article>)}</div>
      </div>
    </AdminLayout>;
  }
  export default AdminBannerPage;
