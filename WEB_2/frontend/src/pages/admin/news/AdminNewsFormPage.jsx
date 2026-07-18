import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { fetchAdminNews, saveNews } from "../../../services/contentService";
import { uploadImageToCloudinary } from "../../../services/cloudinaryService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const EMPTY = { title: "", summary: "", imageUrl: "", content: "", active: true };

function AdminNewsFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (isEdit) {
        if (location.state?.article) {
          const a = location.state.article;
          setForm({ ...a, active: a.active !== false });
          setLoading(false);
        } else {
          try {
            const response = await fetchAdminNews();
            const a = response.data?.find((item) => String(item.id) === String(id));
            if (a) {
              setForm({ ...a, active: a.active !== false });
            } else {
              showToast("Không tìm thấy tin tức", "error");
              navigate("/admin/news");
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

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const imageUrl = await uploadImageToCloudinary(file, "news");
      setForm((current) => ({ ...current, imageUrl }));
      showToast("Tải ảnh thành công");
    } catch {
      showToast("Tải ảnh thất bại, vui lòng thử lại.", "error");
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await saveNews(form);
      showToast(isEdit ? "Cập nhật tin tức thành công" : "Đã đăng tin mới", "success");
      navigate("/admin/news");
    } catch (error) {
      showToast(error.response?.data?.message || "Không lưu được tin tức", "error");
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
        <div className="adm-page-eyebrow">Quản trị nội dung</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">{isEdit ? "Chỉnh sửa tin" : "Đăng tin mới"}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="adm-panel p-4" style={{ maxWidth: 900, margin: "0 auto" }}>
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="adm-label">Tiêu đề <span className="text-danger">*</span></label>
              <input className="adm-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Mô tả ngắn</label>
              <input className="adm-input" value={form.summary || ""} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Ảnh bài viết</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input type="file" accept="image/*" className="adm-input" disabled={uploadingImage} onChange={uploadImage} style={{ padding: 6 }} />
                {uploadingImage && <div className="spinner-border text-danger spinner-border-sm"></div>}
              </div>
              {form.imageUrl && (
                <div style={{ position: "relative", marginTop: 10, display: "inline-block" }}>
                  <img src={form.imageUrl} alt="Xem trước" style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)" }} />
                  <button type="button" style={{ position: "absolute", top: -8, right: -8, width: 24, height: 24, borderRadius: "50%", background: "#fb7185", color: "#fff", border: "none" }} onClick={() => setForm({ ...form, imageUrl: "" })}>
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              )}
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Nội dung <span className="text-danger">*</span></label>
              <textarea className="adm-input" rows="8" required value={form.content || ""} onChange={(e) => setForm({ ...form, content: e.target.value })}></textarea>
            </div>

            <div className="col-12 mt-3">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" id="news-active" checked={form.active !== false} onChange={(e) => setForm({ ...form, active: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#818cf8" }} />
                <label htmlFor="news-active" style={{ fontSize: "0.85rem", color: "#e2e8f0", cursor: "pointer", fontWeight: 600 }}>Hiển thị công khai</label>
              </div>
            </div>

            <div className="col-12 mt-4" style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>Hủy</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={uploadingImage || saving}>
                {saving ? <div className="spinner-border spinner-border-sm"></div> : (isEdit ? "Cập Nhật" : "Đăng Tin")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default AdminNewsFormPage;
