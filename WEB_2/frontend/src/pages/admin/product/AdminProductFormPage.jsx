import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import {
  getProductById,
  createProduct,
  updateProduct,
  getAdminCategories,
  getProductVariants,
  saveProductVariants,
} from "../../../services/productService";
import { uploadImageToCloudinary } from "../../../services/cloudinaryService";
import { showToast } from "../../../services/shopConfigService";
import { checkActiveProduct } from "../../../services/orderService";
import "../../../styles/AdminStyles.css";

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  originalPrice: "",
  quantity: "",
  imageUrl: "",
  imageUrls: [],
  categoryId: "",
};

function AdminProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [hasSale, setHasSale] = useState(false);
  const [sizes, setSizes] = useState([
    { name: "M", color: "", sku: "", price: "", salePrice: "", stock: 0 },
    { name: "L", color: "", sku: "", price: "", salePrice: "", stock: 0 }
  ]);

  useEffect(() => {
    const init = async () => {
      try {
        const catRes = await getAdminCategories();
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);

        if (isEdit) {
          if (location.state?.product) {
            populateForm(location.state.product);
            setLoading(false);
          } else {
            const prodRes = await getProductById(id);
            if (prodRes.data) populateForm(prodRes.data);
            setLoading(false);
          }
          
          try {
            const variantsRes = await getProductVariants(id, true);
            if (variantsRes.data?.length) {
              setSizes(variantsRes.data);
            }
          } catch (e) {
            console.error("Lỗi lấy biến thể:", e);
          }
        }
      } catch (error) {
        showToast("Lỗi tải dữ liệu. Vui lòng thử lại sau.", "error");
        setLoading(false);
      }
    };
    init();
  }, [id, isEdit]);

  const populateForm = (p) => {
    const originalPrice = p.originalPrice || "";
    setForm({
      name: p.name || p.productName || "",
      description: p.description || p.discription || "",
      price: p.price || "",
      originalPrice,
      quantity: p.quantity || p.availability || "",
      imageUrl: p.imageUrl || p.imageUrls?.[0] || "",
      imageUrls: Array.isArray(p.imageUrls) && p.imageUrls.length ? p.imageUrls : (p.imageUrl ? [p.imageUrl] : []),
      categoryId: p.categoryId || p.category || "",
    });
    setHasSale(!!originalPrice);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImage(true);
    try {
      const urls = [];
      for (const file of files) {
        urls.push(await uploadImageToCloudinary(file, "products"));
      }
      setForm((current) => {
        const imageUrls = [...(current.imageUrls || []), ...urls];
        return { ...current, imageUrls, imageUrl: imageUrls[0] || "" };
      });
      showToast(`Đã tải ${urls.length} ảnh lên Cloudinary`);
    } catch (error) {
      showToast("Lỗi upload ảnh lên Cloudinary! Vui lòng thử lại.", "error");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const removeImage = (index) => {
    setForm((current) => {
      const imageUrls = (current.imageUrls || []).filter((_, itemIndex) => itemIndex !== index);
      return { ...current, imageUrls, imageUrl: imageUrls[0] || "" };
    });
  };

  const setPrimaryImage = (index) => {
    setForm((current) => {
      const imageUrls = [...(current.imageUrls || [])];
      const [selected] = imageUrls.splice(index, 1);
      if (selected) imageUrls.unshift(selected);
      return { ...current, imageUrls, imageUrl: imageUrls[0] || "" };
    });
  };

  const buildPayload = () => ({
    ...form,
    price: Number(form.price),
    originalPrice: hasSale && form.originalPrice ? Number(form.originalPrice) : null,
    quantity: Number(form.quantity),
    categoryId: String(form.categoryId),
    imageUrl: form.imageUrls?.[0] || form.imageUrl || "",
    imageUrls: form.imageUrls?.length ? form.imageUrls : (form.imageUrl ? [form.imageUrl] : []),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast("Vui lòng nhập tên sản phẩm", "error");
      return;
    }
    if (!form.categoryId) {
      showToast("Vui lòng chọn danh mục", "error");
      return;
    }
    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) {
      showToast("Vui lòng nhập giá bán hợp lệ", "error");
      return;
    }
    if (!Number.isFinite(Number(form.quantity)) || Number(form.quantity) < 0) {
      showToast("Vui lòng nhập tồn kho hợp lệ", "error");
      return;
    }
    if (!form.imageUrls?.length && !form.imageUrl) {
      showToast("Vui lòng chọn ít nhất một ảnh sản phẩm", "error");
      return;
    }
    if (hasSale && Number(form.originalPrice) <= Number(form.price)) {
      showToast("Giá gốc phải lớn hơn giá sale!", "error");
      return;
    }
    
    setSaving(true);
    try {
      if (isEdit) {
        const activeRes = await checkActiveProduct(id);
        if (activeRes.data === true) {
          showToast("Không thể sửa! Sản phẩm này đang nằm trong đơn hàng chưa hoàn tất.", "error");
          setSaving(false);
          return;
        }
      }

      const payload = buildPayload();
      let prodId = id;
      
      if (isEdit) {
        await updateProduct(id, payload);
        showToast("Cập nhật sản phẩm thành công!");
      } else {
        const response = await createProduct(payload);
        prodId = response.data.id;
        showToast("Thêm sản phẩm thành công!");
      }

      const validSizes = sizes.filter((size) => size.name && size.price).map((size) => ({
        ...size, 
        price: Number(size.price), 
        salePrice: size.salePrice ? Number(size.salePrice) : null,
        stock: Number(size.stock || 0),
        active: true
      }));
      
      if (validSizes.length > 0) {
        await saveProductVariants(prodId, validSizes);
      }

      navigate("/admin/products");
    } catch (error) {
      const message = error.response?.data?.message || (isEdit ? "Cập nhật sản phẩm thất bại!" : "Thêm sản phẩm thất bại!");
      showToast(message, "error");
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
        <div className="adm-page-eyebrow">Quản lý sản phẩm</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">{isEdit ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="adm-panel p-4" style={{ maxWidth: 900, margin: "0 auto" }}>
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="adm-label">Tên sản phẩm <span className="text-danger">*</span></label>
              <input name="name" type="text" className="adm-input" placeholder="Ví dụ: Giày Nike Air Max" value={form.name} onChange={handleChange} required />
            </div>
            
            <div className="col-md-6">
              <label className="adm-label">Danh mục <span className="text-danger">*</span></label>
              <select name="categoryId" className="adm-input adm-select" value={form.categoryId} onChange={handleChange} required>
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="col-12 mt-4">
              <label className="adm-label">Tùy chọn khuyến mãi</label>
              <div className="form-check" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input className="form-check-input" type="checkbox" id="hasSale" checked={hasSale} onChange={(e) => {
                  setHasSale(e.target.checked);
                  if (!e.target.checked) setForm({ ...form, originalPrice: "" });
                }} />
                <label className="form-check-label fw-semibold" htmlFor="hasSale">
                  Sản phẩm đang giảm giá (có giá sale)
                </label>
              </div>
            </div>

            {hasSale ? (
              <>
                <div className="col-md-6">
                  <label className="adm-label">Giá gốc (VNĐ) <span className="text-danger">*</span></label>
                  <input name="originalPrice" type="number" className="adm-input" placeholder="Giá trước khi giảm" value={form.originalPrice} onChange={handleChange} required />
                </div>
                <div className="col-md-6">
                  <label className="adm-label">Giá sale (VNĐ) <span className="text-danger">*</span></label>
                  <input name="price" type="number" className="adm-input" placeholder="Giá bán sau giảm" value={form.price} onChange={handleChange} required />
                </div>
              </>
            ) : (
              <div className="col-md-6">
                <label className="adm-label">Giá bán (VNĐ) <span className="text-danger">*</span></label>
                <input name="price" type="number" className="adm-input" placeholder="Giá bán sản phẩm" value={form.price} onChange={handleChange} required />
              </div>
            )}

            <div className="col-md-6">
              <label className="adm-label">Tổng tồn kho <span className="text-danger">*</span></label>
              <input name="quantity" type="number" className="adm-input" value={form.quantity} onChange={handleChange} required />
            </div>
            
            <div className="col-md-6">
              <label className="adm-label">Hình ảnh sản phẩm</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input type="file" accept="image/*" multiple className="adm-input" onChange={handleImageUpload} disabled={uploadingImage} style={{ padding: 6 }}/>
                {uploadingImage && <div className="spinner-border text-danger spinner-border-sm"></div>}
              </div>
              {(form.imageUrls || []).length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))", gap: 10, marginTop: 10 }}>
                  {form.imageUrls.map((url, index) => (
                    <div key={`${url}-${index}`} style={{ position: "relative", border: index === 0 ? "2px solid #34d399" : "1px solid rgba(255,255,255,0.12)", borderRadius: 8, padding: 3 }}>
                      <img src={url} alt={`Ảnh sản phẩm ${index + 1}`} style={{ width: "100%", height: 92, objectFit: "cover", borderRadius: 6 }}/>
                      <button type="button" title="Xóa ảnh" style={{ position: "absolute", top: -8, right: -8, width: 24, height: 24, borderRadius: "50%", background: "#fb7185", color: "#fff", border: "none" }} onClick={() => removeImage(index)}>
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                      {index === 0 ? (
                        <span className="adm-badge adm-badge--emerald" style={{ position: "absolute", left: 6, bottom: 6, fontSize: "0.62rem" }}>Ảnh chính</span>
                      ) : (
                        <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" style={{ position: "absolute", left: 6, bottom: 6, padding: "3px 6px", fontSize: "0.62rem" }} onClick={() => setPrimaryImage(index)}>
                          Đặt chính
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-12 mt-4">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <label className="adm-label mb-0">Biến thể (Size & Màu sắc), SKU, Giá và Tồn kho</label>
              </div>
              <div className="row g-2 mb-1 text-muted small fw-semibold" style={{ color: "#94a3b8" }}>
                <div className="col-2">Size</div>
                <div className="col-2">Màu sắc</div>
                <div className="col-2">SKU</div>
                <div className="col-2">Giá gốc</div>
                <div className="col-2">Giá sale</div>
                <div className="col-1">Tồn</div>
                <div className="col-1"></div>
              </div>
              
              {sizes.map((size, index) => (
                <div className="row g-2 mb-2 align-items-center" key={index}>
                  <div className="col-2">
                    <input className="adm-input" placeholder="Size" value={size.name} onChange={(e) => setSizes(sizes.map((item,i)=>i===index?{...item,name:e.target.value}:item))}/>
                  </div>
                  <div className="col-2">
                    <input className="adm-input" placeholder="Màu sắc" value={size.color||""} onChange={(e) => setSizes(sizes.map((item,i)=>i===index?{...item,color:e.target.value}:item))}/>
                  </div>
                  <div className="col-2">
                    <input className="adm-input" placeholder="SKU" value={size.sku||""} onChange={(e) => setSizes(sizes.map((item,i)=>i===index?{...item,sku:e.target.value}:item))}/>
                  </div>
                  <div className="col-2">
                    <input className="adm-input" type="number" placeholder="Giá gốc" value={size.price} onChange={(e) => setSizes(sizes.map((item,i)=>i===index?{...item,price:e.target.value}:item))}/>
                  </div>
                  <div className="col-2">
                    <input className="adm-input" type="number" placeholder="Giá sale" value={size.salePrice||""} onChange={(e) => setSizes(sizes.map((item,i)=>i===index?{...item,salePrice:e.target.value}:item))}/>
                  </div>
                  <div className="col-1">
                    <input className="adm-input" type="number" min="0" placeholder="Tồn" value={size.stock||0} onChange={(e) => setSizes(sizes.map((item,i)=>i===index?{...item,stock:e.target.value}:item))}/>
                  </div>
                  <div className="col-1">
                    <button type="button" className="adm-btn adm-btn--danger w-100" style={{ padding: "0.5rem" }} onClick={()=>setSizes(sizes.filter((_,i)=>i!==index))}><i className="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              ))}
              <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm mt-2" onClick={()=>setSizes([...sizes,{name:"",color:"",sku:"",price:"",salePrice:"",stock:0}])}>
                <i className="fa-solid fa-plus"></i> Thêm biến thể
              </button>
            </div>

            <div className="col-12 mt-4">
              <label className="adm-label">Mô tả sản phẩm</label>
              <textarea name="description" className="adm-input" rows="4" placeholder="Mô tả ngắn về sản phẩm..." value={form.description} onChange={handleChange}></textarea>
            </div>

            <div className="col-12 mt-4" style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>Hủy</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={uploadingImage || saving}>
                {saving ? <div className="spinner-border spinner-border-sm"></div> : (isEdit ? "Cập Nhật" : "Lưu Sản Phẩm")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default AdminProductFormPage;
