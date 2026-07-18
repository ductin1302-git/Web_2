import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import UserLayout from "../../../layouts/UserLayout";
import { getWishlist, removeFromWishlist } from "../../../services/authService";
import { getProductById } from "../../../services/productService";
import { showToast } from "../../../services/shopConfigService";
import "./WishlistPage.css";

const fallbackImg = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80";

function WishlistPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadWishlist = async () => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) { navigate("/login"); return; }
    try {
      const res = await getWishlist(userId);
      const productIds = res.data || [];
      const loaded = (await Promise.all(
        productIds.map(id => getProductById(id).then(r => r.data).catch(() => null))
      )).filter(Boolean);
      setProducts(loaded);
    } catch {
      showToast("Không thể tải danh sách yêu thích", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadWishlist(); }, []);

  const handleRemove = async (productId) => {
    const userId = sessionStorage.getItem("userId");
    try {
      await removeFromWishlist(userId, productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
      showToast("Đã bỏ yêu thích");
    } catch {
      showToast("Lỗi xóa sản phẩm", "error");
    }
  };

  return (
    <UserLayout>
      <main className="wl-root">
        {/* Hero strip */}
        <div className="wl-hero">
          <div className="wl-hero-inner">
            <div className="wl-hero-badge">
              <i className="fa-solid fa-heart" />
              <span>Yêu thích</span>
            </div>
            <h1>Sản phẩm yêu thích</h1>
            <p>Những sản phẩm bạn đã đánh dấu — mua ngay khi sẵn sàng.</p>
          </div>
        </div>

        <section className="wl-section">
          <div className="wl-header">
            <span className="wl-count">
              {loading ? "..." : `${products.length} sản phẩm`}
            </span>
            <Link to="/products" className="wl-browse-btn">
              <i className="fa-solid fa-plus" /> Tiếp tục mua sắm
            </Link>
          </div>

          {loading ? (
            <div className="wl-grid">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="wl-skeleton" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="wl-empty">
              <div className="wl-empty-icon">
                <i className="fa-regular fa-heart" />
              </div>
              <h3>Chưa có sản phẩm yêu thích</h3>
              <p>Nhấn vào icon trái tim trên sản phẩm để lưu vào đây nhé!</p>
              <Link to="/products" className="wl-empty-btn">
                <i className="fa-solid fa-bolt" /> Khám phá ngay
              </Link>
            </div>
          ) : (
            <div className="wl-grid">
              {products.map(p => {
                const price = Number(p.price || 0);
                const original = Number(p.originalPrice || 0);
                const discount = original > price ? Math.round(((original - price) / original) * 100) : 0;
                return (
                  <article className="wl-card" key={p.id}>
                    {discount > 0 && (
                      <span className="wl-badge">-{discount}%</span>
                    )}
                    <button
                      className="wl-remove-btn"
                      onClick={() => handleRemove(p.id)}
                      title="Bỏ yêu thích"
                    >
                      <i className="fa-solid fa-heart-crack" />
                    </button>
                    <Link to={`/products/${p.id}`} className="wl-img-wrap">
                      <img
                        src={p.imageUrl || fallbackImg}
                        alt={p.name}
                        onError={e => { e.currentTarget.src = fallbackImg; }}
                      />
                      <div className="wl-img-overlay">
                        <span>Xem chi tiết</span>
                      </div>
                    </Link>
                    <div className="wl-card-body">
                      <h3>{p.name || p.productName}</h3>
                      <p>{p.description || p.discription || ""}</p>
                      <div className="wl-price-row">
                        <strong>{price.toLocaleString("vi-VN")}đ</strong>
                        {original > price && (
                          <del>{original.toLocaleString("vi-VN")}đ</del>
                        )}
                      </div>
                      <Link to={`/products/${p.id}`} className="wl-view-btn">
                        <i className="fa-solid fa-arrow-right" /> Xem sản phẩm
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </UserLayout>
  );
}

export default WishlistPage;
