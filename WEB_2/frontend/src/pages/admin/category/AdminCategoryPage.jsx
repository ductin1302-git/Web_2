import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../../services/productService";
import { uploadImageToCloudinary } from "../../../services/cloudinaryService";
import AdminLayout from "../../../layouts/AdminLayout";
import { showToast } from "../../../services/shopConfigService";
import { compareText, matchesAnyField, toNumber } from "../../../utils/adminSearch";
import "../../../styles/AdminStyles.css";

function AdminCategoryPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const loadCategories = async () => {
    try {
      const res = await getAdminCategories();
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Lỗi lấy danh mục:", error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (cat) => {
    navigate(`/admin/categories/${cat.id}/edit`, { state: { category: cat } });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa danh mục này?")) return;
    try {
      await deleteCategory(id);
      showToast("Xóa danh mục thành công!");
      loadCategories();
    } catch (error) {
      showToast("Xóa danh mục thất bại!", "error");
      console.error(error);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(loadCategories, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredCategories = useMemo(() => {
    const result = categories.filter((category) => matchesAnyField(category, searchTerm, [
      (item) => item.id,
      (item) => item.name,
      (item) => item.description,
    ]));

    return [...result].sort((left, right) => {
      if (sortBy === "name") return compareText(left.name, right.name);
      return toNumber(right.id) - toNumber(left.id);
    });
  }, [categories, searchTerm, sortBy]);

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Danh mục sản phẩm</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Quản Lý Danh Mục</h1>
            <p className="adm-page-subtitle">Chỉ hiển thị danh mục do admin thêm vào hệ thống</p>
          </div>
          <button className="adm-btn adm-btn--primary" onClick={() => navigate("/admin/categories/create")}>
            <i className="fa-solid fa-plus"></i> Thêm danh mục
          </button>
        </div>
      </div>

      <div className="adm-panel">
        <div className="adm-panel-head" style={{ flexWrap: "wrap", gap: "1rem" }}>
          <span className="adm-panel-title"><i className="fa-solid fa-layer-group adm-text-cyan"></i> Danh sách</span>
          <div className="adm-toolbar" style={{ margin: 0 }}>
            <div className="adm-search">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input placeholder="Tên danh mục, mã, mô tả..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <select className="adm-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Mới nhất</option>
              <option value="name">Tên A-Z</option>
            </select>
          </div>
          <span className="adm-text-muted adm-fs-sm">Hiển thị {filteredCategories.length}/{categories.length} danh mục</span>
        </div>
        {loading ? (
          <div className="adm-empty"><div className="spinner-border text-danger" role="status"></div></div>
        ) : categories.length === 0 ? (
          <div className="adm-empty">
            <i className="fa-solid fa-layer-group"></i>
            <p>Chưa có danh mục nào. Bấm <strong>Thêm danh mục</strong> để bắt đầu.</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="adm-empty"><p>Không có danh mục phù hợp.</p></div>
        ) : (
          <table className="adm-table" style={{ minWidth: 600 }}>
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th>Tên danh mục</th>
                <th style={{ width: 80 }}>Hình</th>
                <th>Mô tả</th>
                <th style={{ textAlign: "right", width: 180 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.map((cat) => (
                <tr key={cat.id}>
                  <td><span className="adm-badge">{cat.id}</span></td>
                  <td><strong>{cat.name}</strong></td>
                  <td>{cat.imageUrl ? <img src={cat.imageUrl} alt={cat.name} style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6 }} /> : <span className="adm-text-dim">N/A</span>}</td>
                  <td className="adm-text-dim">{cat.description || "—"}</td>
                  <td style={{ textAlign: "right" }}>
                    <button className="adm-btn adm-btn--indigo adm-btn--sm" onClick={() => handleStartEdit(cat)} style={{ marginRight: 6 }}><i className="fa-solid fa-pen"></i></button>
                    <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => handleDelete(cat.id)}><i className="fa-solid fa-trash"></i></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}

export default AdminCategoryPage;
