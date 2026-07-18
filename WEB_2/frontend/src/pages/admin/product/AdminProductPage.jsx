import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAdminProducts,
  getAdminProductsPage,
  createProduct,
  updateProduct,
  deleteProduct,
  getAdminCategories,
  getProductVariants,
  saveProductVariants,
} from "../../../services/productService";
import { checkActiveProduct } from "../../../services/orderService";
import { uploadImageToCloudinary } from "../../../services/cloudinaryService";
import AdminLayout from "../../../layouts/AdminLayout";
import { compareText, matchesAnyField, toNumber } from "../../../utils/adminSearch";
import "../../../styles/AdminStyles.css";

function AdminProductPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [saleFilter, setSaleFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [serverPage, setServerPage] = useState(0);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const pageSize = 10;

  const loadProducts = async () => {
    try {
      const sortMap = {
        newest: "id,desc",
        name: "productName,asc",
        priceAsc: "price,asc",
        priceDesc: "price,desc",
        stockAsc: "availability,asc",
        stockDesc: "availability,desc",
      };
      const res = await getAdminProductsPage({ page: serverPage, size: pageSize, q: searchTerm, sort: sortMap[sortBy] || "id,desc" });
      if (res.data?.content) {
        setProducts(res.data.content);
        setServerTotalPages(res.data.totalPages || 1);
      } else {
        setProducts(Array.isArray(res.data) ? res.data : []);
        setServerTotalPages(1);
      }
    } catch (error) {
      console.error(error);
      try {
        const fallback = await getAdminProducts();
        setProducts(Array.isArray(fallback.data) ? fallback.data : []);
        setServerTotalPages(1);
      } catch {
        setProducts([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await getAdminCategories();
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Lỗi lấy danh mục:", error);
      setCategories([]);
    }
  };

  const handleStartEdit = async (p) => {
    try {
      const activeRes = await checkActiveProduct(p.id);
      if (activeRes.data === true) {
        alert("Không thể sửa! Sản phẩm này đang nằm trong đơn hàng chưa hoàn tất.");
        return;
      }
    } catch (error) {
      console.error("Lỗi kiểm tra trạng thái sản phẩm:", error);
    }
    
    navigate(`/admin/products/${p.id}/edit`, { state: { product: p } });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa sản phẩm này?")) return;

    try {
      const activeRes = await checkActiveProduct(id);
      if (activeRes.data === true) {
        alert("Không thể xóa! Sản phẩm này đang nằm trong đơn hàng chưa hoàn tất.");
        return;
      }
    } catch (error) {
      console.error("Lỗi kiểm tra trạng thái sản phẩm:", error);
    }

    try {
      await deleteProduct(id);
      alert("Xóa sản phẩm thành công!");
      loadProducts();
    } catch (error) {
      alert("Xóa sản phẩm thất bại!");
      console.error(error);
    }
  };

  useEffect(() => {
    loadCategories();
      }, []);

  useEffect(() => {
    loadProducts();
  }, [serverPage, searchTerm, sortBy]);

  useEffect(() => {
    setServerPage(0);
  }, [searchTerm, sortBy]);

  const getCategoryName = (catId) => {
    const found = categories.find((cat) => String(cat.id) === String(catId));
    return found ? found.name : `Danh mục #${catId}`;
  };

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const stock = toNumber(product.quantity ?? product.availability);
      const price = toNumber(product.price);
      const originalPrice = toNumber(product.originalPrice);
      const categoryId = String(product.categoryId ?? product.category ?? "");
      const matchesSearch = matchesAnyField(product, searchTerm, [
        (item) => item.id,
        (item) => item.name || item.productName,
        (item) => item.description || item.discription,
        (item) => getCategoryName(item.categoryId || item.category),
      ]);
      const matchesCategory = categoryFilter === "ALL" || categoryId === categoryFilter;
      const matchesStock =
        stockFilter === "ALL" ||
        (stockFilter === "OUT" && stock <= 0) ||
        (stockFilter === "LOW" && stock > 0 && stock <= 10) ||
        (stockFilter === "AVAILABLE" && stock > 10);
      const matchesSale =
        saleFilter === "ALL" ||
        (saleFilter === "SALE" && originalPrice > price) ||
        (saleFilter === "NORMAL" && originalPrice <= 0);

      return matchesSearch && matchesCategory && matchesStock && matchesSale;
    });

    return [...result].sort((left, right) => {
      if (sortBy === "name") return compareText(left.name || left.productName, right.name || right.productName);
      if (sortBy === "priceAsc") return toNumber(left.price) - toNumber(right.price);
      if (sortBy === "priceDesc") return toNumber(right.price) - toNumber(left.price);
      if (sortBy === "stockAsc") return toNumber(left.quantity ?? left.availability) - toNumber(right.quantity ?? right.availability);
      if (sortBy === "stockDesc") return toNumber(right.quantity ?? right.availability) - toNumber(left.quantity ?? left.availability);
      return toNumber(right.id) - toNumber(left.id);
    });
  }, [products, categories, searchTerm, categoryFilter, stockFilter, saleFilter, sortBy]);



  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Quản lý sản phẩm</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">Sản phẩm</h1>
          <button className="adm-btn adm-btn--primary" onClick={() => navigate("/admin/products/create")}>
            <i className="fa-solid fa-plus"></i> Thêm sản phẩm
          </button>
        </div>
      </div>

      <div className="adm-panel">
        <div className="adm-panel-head" style={{ flexWrap: "wrap", gap: "1rem" }}>
          <span className="adm-panel-title"><i className="fa-solid fa-dumbbell adm-text-rose"></i> Danh sách sản phẩm</span>
          <div className="adm-toolbar" style={{ margin: 0 }}>
            <div className="adm-search">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input placeholder="Têm tên, mã, danh mục..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <select className="adm-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="ALL">Tất cả danh mục</option>
              {categories.map((cat) => <option key={cat.id} value={String(cat.id)}>{cat.name}</option>)}
            </select>
            <select className="adm-select" value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
              <option value="ALL">Tồn kho</option>
              <option value="OUT">Hết hàng</option>
              <option value="LOW">Sắp hết</option>
              <option value="AVAILABLE">Còn nhiều</option>
            </select>
            <select className="adm-select" value={saleFilter} onChange={(e) => setSaleFilter(e.target.value)}>
              <option value="ALL">Khuyến mãi</option>
              <option value="SALE">Đang sale</option>
              <option value="NORMAL">Giá thường</option>
            </select>
            <select className="adm-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Mới nhất</option>
              <option value="name">Tên A-Z</option>
              <option value="priceAsc">Giá tăng</option>
              <option value="priceDesc">Giá giảm</option>
              <option value="stockAsc">Tồn tăng</option>
              <option value="stockDesc">Tồn giảm</option>
            </select>
          </div>
          <span className="adm-text-muted adm-fs-sm">Hiển thị {filteredProducts.length}/{products.length} sản phẩm</span>
        </div>
        {loading ? (
          <div className="text-center my-5">
            <div className="spinner-border text-danger" role="status">
              <span className="visually-hidden">Đang tải...</span>
            </div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center my-5 py-4 text-muted">
            <i className="fa-solid fa-mug-hot fs-1 mb-3 d-block opacity-50"></i>
            Chưa có sản phẩm nào. Bấm <strong>Thêm sản phẩm</strong> để bắt đầu.
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center my-5 py-4 text-muted">
            Không có sản phẩm phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <>
          <table className="adm-table" style={{ minWidth: 900 }}>
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th style={{ width: 70 }}>Hình</th>
                <th>Tên sản phẩm</th>
                <th>Danh mục</th>
                <th>Giá bán</th>
                <th>Giá gốc</th>
                <th>Tồn kho</th>
                <th style={{ textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const stock = p.quantity ?? p.availability ?? 0;
                const hasStock = stock > 10;
                const lowStock = stock > 0 && stock <= 10;
                return (
                  <tr key={p.id}>
                    <td><span style={{ color: "#fb7185", fontFamily: "monospace", fontWeight: 700 }}>#{p.id}</span></td>
                    <td>
                      <img
                        src={p.imageUrl || "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=500&auto=format&fit=crop"}
                        alt={p.name || p.productName}
                        className="adm-img-preview"
                      />
                    </td>
                    <td style={{ fontWeight: 600, color: "#e2e8f0" }}>{p.name || p.productName}</td>
                    <td>
                      <span className="adm-badge adm-badge--violet">{getCategoryName(p.categoryId || p.category)}</span>
                    </td>
                    <td style={{ color: "#fb7185", fontWeight: 700 }}>{(p.price || 0).toLocaleString("vi-VN")} đ</td>
                    <td style={{ color: "#64748b", textDecoration: p.originalPrice ? "line-through" : "none" }}>
                      {p.originalPrice ? `${p.originalPrice.toLocaleString("vi-VN")} đ` : "—"}
                    </td>
                    <td>
                      {stock <= 0
                        ? <span className="adm-badge adm-badge--rose">Hết hàng</span>
                        : lowStock
                          ? <span className="adm-badge adm-badge--amber">{stock} - Sắp hết</span>
                          : <span className="adm-badge adm-badge--emerald">{stock}</span>
                      }
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <button className="adm-btn adm-btn--indigo adm-btn--sm" onClick={() => handleStartEdit(p)}>
                          <i className="fa-solid fa-pen-to-square"></i> Sửa
                        </button>
                        <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => handleDelete(p.id)}>
                          <i className="fa-solid fa-trash-can"></i> Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {serverTotalPages > 1 && (
            <div className="adm-pagination">
              <button className="adm-page-btn" disabled={serverPage === 0} onClick={() => setServerPage(p => Math.max(0, p - 1))}>
                <i className="fa-solid fa-chevron-left"></i>
              </button>
              <span style={{ color: "#64748b", fontSize: "0.82rem", padding: "0 8px" }}>Trang {serverPage + 1}/{serverTotalPages}</span>
              <button className="adm-page-btn" disabled={serverPage >= serverTotalPages - 1} onClick={() => setServerPage(p => Math.min(serverTotalPages - 1, p + 1))}>
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}

export default AdminProductPage;
