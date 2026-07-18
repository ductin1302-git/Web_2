import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { fetchBanners, saveBannerApi, uploadBannerApi } from "../../../services/commerceService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const EMPTY = { label: "", title: "", description: "", imageUrl: "", link: "/products", position: "PROMOTION", featured: false, active: true, sortOrder: 1, startsAt: "", endsAt: "" };
const positions = { HERO: "Slider đầu trang", PROMOTION: "Ưu đãi hot", NEW_PRODUCT: "Món mới", CONTENT: "Banner nội dung", PRODUCT_PAGE: "Trang sản phẩm" };

function AdminBannerFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (isEdit) {
        if (location.state?.banner) {
          const b = location.state.banner;
          setForm({ ...b, startsAt: b.startsAt?.slice(0, 16) || "", endsAt: b.endsAt?.slice(0, 16) || "" });
          setLoading(false);
        } else {
          try {
            const res = await fetchBanners(true);
            const b = res.data.find((item) => String(item.id) === String(id));
            if (b) {
              setForm({ ...b, startsAt: b.startsAt?.slice(0, 16) || "", endsAt: b.endsAt?.slice(0, 16) || "" });
            } else {
              showToast("Không tìm thấy banner", "error");
              navigate("/admin/banners");
            }
          } catch (error) {
            showToast("Lỗi tải dữ liệu", "error");
          } finally {
            setLoading(false);
          }
        }
      }
    };
    init();
  }, [id, isEdit, location.state, navigate]);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data } = await uploadBannerApi(file);
      setForm((current) => ({ ...current, imageUrl: data.url }));
      showToast("Đã tải ảnh lên máy chủ");
    } catch (error) {
      showToast(error.response?.data?.message || "Tải ảnh thất bại", "error");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.imageUrl) return showToast("Vui lòng chọn ảnh", "error");
    
    setSaving(true);
    try {
      await saveBannerApi({ ...form, sortOrder: Number(form.sortOrder), startsAt: form.startsAt || null, endsAt: form.endsAt || null });
      showToast(isEdit ? "Cập nhật banner thành công!" : "Đã thêm banner!");
      navigate("/admin/banners");
    } catch (error) {
      showToast("Có lỗi xảy ra khi lưu banner", "error");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <AdminLayout><div className="text-center mt-5"><div className="spinner-border text-primary" /></div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="adm-page-header mb-4">
        <div className="adm-page-eyebrow">Quản trị giao diện</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">{isEdit ? "Chỉnh sửa banner" : "Thêm banner mới"}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="adm-panel p-4" style={{ maxWidth: 800, margin: "0 auto" }}>
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="adm-label">Tiêu đề <span className="text-danger">*</span></label>
              <input required className="adm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            
            <div className="col-md-4">
              <label className="adm-label">Vị trí <span className="text-danger">*</span></label>
              <select className="adm-input adm-select" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
                {Object.entries(positions).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Mô tả</label>
              <textarea className="adm-input" rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Ảnh banner <span className="text-danger">*</span></label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input type="file" accept="image/*" className="adm-input" disabled={uploading} onChange={upload} style={{ padding: 6 }} />
                {uploading && <div className="spinner-border text-danger spinner-border-sm"></div>}
              </div>
              {form.imageUrl && (
                <div style={{ position: "relative", marginTop: 10, display: "inline-block" }}>
                  <img src={form.imageUrl} alt="Xem trước" style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)" }} />
                  <button type="button" style={{ position: "absolute", top: -8, right: -8, width: 24, height: 24, borderRadius: "50%", background: "#fb7185", color: "#fff", border: "none" }} onClick={() => setForm({ ...form, imageUrl: "" })}>
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              )}
            </div>

            <div className="col-md-8 mt-3">
              <label className="adm-label">Liên kết (URL đích)</label>
              <input className="adm-input" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
            </div>
            <div className="col-md-4 mt-3">
              <label className="adm-label">Thứ tự ưu tiên</label>
              <input type="number" min="1" className="adm-input" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </div>

            <div className="col-md-6 mt-3">
              <label className="adm-label">Thời gian bắt đầu hiển thị</label>
              <input type="datetime-local" className="adm-input" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </div>
            <div className="col-md-6 mt-3">
              <label className="adm-label">Thời gian kết thúc hiển thị</label>
              <input type="datetime-local" className="adm-input" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
            </div>

            <div className="col-12 mt-4" style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>Hủy</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={uploading || saving}>
                {saving ? <div className="spinner-border spinner-border-sm"></div> : (isEdit ? "Cập Nhật" : "Lưu Banner")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default AdminBannerFormPage;
