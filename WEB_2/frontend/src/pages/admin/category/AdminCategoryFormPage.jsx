import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import {
  createCategory,
  updateCategory,
  getAdminCategories,
} from "../../../services/productService";
import { uploadImageToCloudinary } from "../../../services/cloudinaryService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const EMPTY_FORM = { name: "", description: "", imageUrl: "" };

function AdminCategoryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (isEdit) {
        if (location.state?.category) {
          setForm({
            name: location.state.category.name,
            description: location.state.category.description || "",
            imageUrl: location.state.category.imageUrl || "",
          });
          setLoading(false);
        } else {
          try {
            const res = await getAdminCategories();
            const cat = res.data.find(c => String(c.id) === String(id));
            if (cat) {
              setForm({
                name: cat.name,
                description: cat.description || "",
                imageUrl: cat.imageUrl || "",
              });
            } else {
              showToast("Không tìm thấy danh mục", "error");
              navigate("/admin/categories");
            }
          } catch (error) {
            showToast("Lỗi tải danh mục", "error");
          } finally {
            setLoading(false);
          }
        }
      }
    };
    init();
  }, [id, isEdit, location.state, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadImageToCloudinary(file, "categories");
      setForm({ ...form, imageUrl: url });
      showToast("Tải ảnh lên thành công");
    } catch {
      showToast("Lỗi upload ảnh lên Cloudinary! Vui lòng thử lại.", "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        await updateCategory(id, form);
        showToast("Cập nhật danh mục thành công!");
      } else {
        await createCategory(form);
        showToast("Thêm danh mục thành công!");
      }
      navigate("/admin/categories");
    } catch (error) {
      showToast(isEdit ? "Cập nhật danh mục thất bại!" : "Thêm danh mục thất bại!", "error");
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
        <div className="adm-page-eyebrow">Quản lý danh mục</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">{isEdit ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="adm-panel p-4" style={{ maxWidth: 800, margin: "0 auto" }}>
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="adm-label">Tên danh mục <span className="text-danger">*</span></label>
              <input name="name" type="text" className="adm-input" placeholder="Ví dụ: Áo thun nam" value={form.name} onChange={handleChange} required />
            </div>

            <div className="col-12 mt-4">
              <label className="adm-label">Mô tả danh mục</label>
              <textarea name="description" className="adm-input" rows="4" placeholder="Mô tả ngắn về danh mục này..." value={form.description} onChange={handleChange}></textarea>
            </div>
            
            <div className="col-12 mt-4">
              <label className="adm-label">Hình ảnh đại diện</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input type="file" accept="image/*" className="adm-input" onChange={handleImageUpload} disabled={uploadingImage} style={{ padding: 6 }}/>
                {uploadingImage && <div className="spinner-border text-danger spinner-border-sm"></div>}
              </div>
              {form.imageUrl && (
                <div style={{ position: "relative", marginTop: 10, display: "inline-block" }}>
                  <img src={form.imageUrl} alt="Xem trước" style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)" }}/>
                  <button type="button" style={{ position: "absolute", top: -8, right: -8, width: 24, height: 24, borderRadius: "50%", background: "#fb7185", color: "#fff", border: "none" }} onClick={() => setForm({...form,imageUrl:""})}>
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              )}
            </div>

            <div className="col-12 mt-4" style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>Hủy</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={uploadingImage || saving}>
                {saving ? <div className="spinner-border spinner-border-sm"></div> : (isEdit ? "Cập Nhật" : "Lưu Danh Mục")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default AdminCategoryFormPage;
