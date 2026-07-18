import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCart, removeCartItem, updateCartQuantity } from "../../../services/cartService";
import { getProductById, getProductVariants } from "../../../services/productService";
import { getCartMeta, notifyCartChanged, removeCartItemMeta, setCartItemMeta, showToast } from "../../../services/shopConfigService";
import UserLayout from "../../../layouts/UserLayout";

function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState(getCartMeta());

  const loadCart = async () => {
    setLoading(true);
    try {
      const response = await getCart();
      const currentMeta = getCartMeta();
      
      let cartChanged = false;
      const validItems = [];
      await Promise.all((response.data || []).map(async (item) => {
        const productId = item.product?.id;
        if (!productId) return;
        
        try {
          if (!item.product.imageUrl) {
             const prodData = await getProductById(productId);
             item.product.imageUrl = prodData.data?.imageUrl || prodData.data?.imageUrls?.[0];
             cartChanged = true;
          }
          
          if (!Number.isFinite(Number(currentMeta[productId]?.stock))) {
            const productResponse = await getProductById(productId);
            const variantsResponse = await getProductVariants(productId).catch(() => ({ data: [] }));
            const selected = (variantsResponse.data || []).find((variant) => variant.sku === currentMeta[productId]?.sku || variant.name === currentMeta[productId]?.size);
            const stock = Number(selected?.stock ?? productResponse.data.quantity ?? productResponse.data.availability ?? 0);
            currentMeta[productId] = { ...currentMeta[productId], stock, sku: selected?.sku || currentMeta[productId]?.sku || "" };
            setCartItemMeta(productId, currentMeta[productId]);
          }
          
          validItems.push(item);
        } catch (e) {
          console.warn(`Sản phẩm ${productId} không còn tồn tại, tự động xóa khỏi giỏ hàng.`);
          removeCartItem(productId, item.variantId).catch(() => {});
          removeCartItemMeta(productId);
          cartChanged = true;
        }
      }));
      
      if (cartChanged) {
        localStorage.setItem(`sportzone_local_cart_${sessionStorage.getItem("userId") || "guest"}`, JSON.stringify(validItems));
      }

      setMeta(currentMeta);
      setCart(validItems);
    } catch (error) {
      console.error("Lỗi tải giỏ hàng:", error);
      setCart([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const handleRemove = async (productId, variantId) => {
    if (!productId) return;
    try {
      await removeCartItem(productId, variantId);
      removeCartItemMeta(productId);
      notifyCartChanged();
      loadCart();
    } catch (error) {
      console.error(error);
      showToast("Xóa sản phẩm thất bại!", "error");
    }
  };

  const persistQuantityDraft = (productId, variantId, quantity) => {
    const maxStock = Number(meta[productId]?.stock ?? Infinity);
    const requested = Math.max(1, Number(quantity) || 1);
    const value = Math.min(requested, maxStock);
    setCart((current) => current.map((row) => (
      row.product?.id === productId && row.variantId === variantId ? { ...row, quantity: value } : row
    )));
    updateCartQuantity(productId, variantId, value, maxStock).catch(() => {});
  };

  const handleQuantity = async (productId, variantId, quantity) => {
    const maxStock = Number(meta[productId]?.stock ?? Infinity);
    const requested = Math.max(1, Number(quantity) || 1);
    const value = Math.min(requested, maxStock);
    try {
      await updateCartQuantity(productId, variantId, value, maxStock);
      await loadCart();
      notifyCartChanged();
      showToast(requested > maxStock ? `Chỉ còn ${maxStock} sản phẩm trong kho` : "Đã cập nhật số lượng", requested > maxStock ? "error" : "success");
    } catch {
      showToast("Không thể cập nhật số lượng", "error");
    }
  };

  const total = Array.isArray(cart) ? cart.reduce((sum, item) => sum + Number(meta[item.product?.id]?.price || item.product?.price || 0) * Number(item.quantity || 0), 0) : 0;

  return (
    <UserLayout>
      <div className="container mt-5 mb-5 pb-4">
        <div className="d-flex align-items-center mb-4">
          <div className="rounded-circle d-flex align-items-center justify-content-center me-3 shadow-sm" style={{ width: 55, height: 55, backgroundColor: "rgba(255, 107, 0, 0.1)", color: "#FF6B00", fontSize: "1.6rem" }}>
            <i className="fa-solid fa-basket-shopping"></i>
          </div>
          <div>
            <h3 className="fw-extrabold mb-1" style={{ color: "#fff", letterSpacing: "0.5px" }}>GIỎ HÀNG CỦA BẠN</h3>
            <small style={{ color: "#a8a8a8" }}>Kiểm tra sản phẩm thể thao trước khi thanh toán</small>
          </div>
        </div>

        {loading ? (
          <div className="text-center my-5"><div className="spinner-border" style={{ color: "var(--primary-color)" }} role="status"><span className="visually-hidden">Đang tải...</span></div></div>
        ) : !cart || !Array.isArray(cart) || cart.length === 0 ? (
          <div className="card shadow-sm border-0 p-5 text-center mx-auto" style={{ minHeight: 400, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "var(--dark-card)", border: "1px solid var(--dark-border)", borderRadius: "var(--card-radius)" }}>
            <div style={{ width: 120, height: 120, borderRadius: "50%", background: "rgba(255, 107, 0, 0.05)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24, boxShadow: "0 0 40px rgba(255, 107, 0, 0.1)" }}>
              <i className="fa-solid fa-cart-shopping" style={{ fontSize: "4rem", color: "var(--primary-color)" }}></i>
            </div>
            <h4 className="fw-bold text-white mb-3" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "2rem", letterSpacing: "0.05em" }}>GIỎ HÀNG TRỐNG!</h4>
            <p className="text-muted mb-4" style={{ fontSize: "1.1rem" }}>Hãy khám phá các trang bị thể thao đỉnh cao và thêm vào giỏ hàng.</p>
            <button className="btn-sport-primary" onClick={() => navigate("/products")}>
              KHÁM PHÁ SẢN PHẨM
            </button>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="card border-0 mb-4" style={{ background: "var(--dark-card)", border: "1px solid var(--dark-border)", borderRadius: "var(--card-radius)", overflow: "hidden", boxShadow: "var(--shadow-card)" }}>
                <div className="table-responsive">
                  <table className="table table-dark table-borderless mb-0 align-middle" style={{ background: "transparent" }}>
                    <thead style={{ background: "rgba(0,0,0,0.3)" }}>
                      <tr>
                        <th className="px-4 py-3 text-muted fw-normal text-uppercase" style={{ fontSize: "0.85rem", letterSpacing: "0.1em" }}>Sản phẩm</th>
                        <th className="py-3 text-muted fw-normal text-uppercase text-center" style={{ fontSize: "0.85rem", letterSpacing: "0.1em" }}>Số lượng</th>
                        <th className="py-3 text-muted fw-normal text-uppercase text-end" style={{ fontSize: "0.85rem", letterSpacing: "0.1em" }}>Giá tiền</th>
                        <th className="py-3 text-muted fw-normal text-uppercase text-center" style={{ fontSize: "0.85rem", letterSpacing: "0.1em" }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cart.map((item) => (
                        <tr key={`${item.product?.id}-${item.variantId || "default"}`} style={{ borderBottom: "1px solid var(--dark-border)" }}>
                          <td className="px-4 py-4">
                            <div className="d-flex align-items-center gap-3">
                              <img src={item.product?.imageUrls?.[0] || item.product?.imageUrl || "https://placehold.co/100x100"} alt="Sản phẩm" style={{ width: 80, height: 80, objectFit: "cover", borderRadius: "12px", border: "1px solid var(--dark-border)" }} />
                              <div>
                                <span className="fw-bold text-white fs-5" style={{ fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: "0.02em" }}>{item.product?.productName || "Sản phẩm"}</span>
                                <small className="d-block text-muted mt-1">Phân loại: <span style={{ color: "var(--primary-color)" }}>{meta[item.product?.id]?.size || "Tiêu chuẩn"}</span></small>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 text-center">
                            <input type="number" min="1" max={meta[item.product?.id]?.stock} className="form-control text-center mx-auto" style={{ width: 80, background: "rgba(0,0,0,0.4)", borderRadius: "8px" }} value={item.quantity} onChange={(event) => persistQuantityDraft(item.product?.id, item.variantId, event.target.value)} onBlur={(event) => handleQuantity(item.product?.id, item.variantId, event.target.value)} />
                            {Number.isFinite(Number(meta[item.product?.id]?.stock)) && <small className="d-block text-muted mt-2" style={{ fontSize: "0.8rem" }}>Còn {meta[item.product?.id].stock}</small>}
                          </td>
                          <td className="py-4 fw-extrabold fs-5 text-end" style={{ color: "var(--primary-color)", fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: "0.05em" }}>
                            {Number((meta[item.product?.id]?.price || item.product?.price || 0) * item.quantity).toLocaleString("vi-VN")}đ
                          </td>
                          <td className="py-4 text-center">
                            <button className="btn" style={{ background: "rgba(255, 59, 48, 0.1)", color: "var(--danger)", border: "1px solid rgba(255, 59, 48, 0.2)", borderRadius: "8px", width: "40px", height: "40px", padding: 0, transition: "all 0.2s" }} onClick={() => handleRemove(item.product?.id, item.variantId)} onMouseEnter={(e) => { e.currentTarget.style.background = "var(--danger)"; e.currentTarget.style.color = "#fff"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255, 59, 48, 0.1)"; e.currentTarget.style.color = "var(--danger)"; }}>
                              <i className="fa-solid fa-trash-can"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card border-0 p-4 sticky-top" style={{ top: "100px", background: "var(--dark-card)", border: "1px solid var(--dark-border)", borderRadius: "var(--card-radius)", boxShadow: "var(--shadow-card)" }}>
                <h5 className="fw-extrabold text-white mb-4" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.6rem", letterSpacing: "0.05em" }}>TÓM TẮT ĐƠN HÀNG</h5>
                <div className="d-flex justify-content-between mb-3 text-muted">
                  <span>Tạm tính</span>
                  <span>{total.toLocaleString("vi-VN")}đ</span>
                </div>
                <div className="d-flex justify-content-between mb-4 text-muted">
                  <span>Phí vận chuyển</span>
                  <span>Chưa tính</span>
                </div>
                <hr style={{ borderColor: "var(--dark-border)", margin: "0 0 20px 0" }} />
                <div className="d-flex justify-content-between mb-4 align-items-end">
                  <span className="text-white text-uppercase" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.05em" }}>Tổng cộng</span>
                  <span style={{ color: "var(--primary-color)", fontFamily: "'Barlow Condensed', sans-serif", fontSize: "2rem", fontWeight: 800, lineHeight: 1 }}>{total.toLocaleString("vi-VN")}đ</span>
                </div>
                <button className="btn-sport-primary w-100 d-flex justify-content-between align-items-center" onClick={() => navigate("/checkout")}>
                  <span>THANH TOÁN</span>
                  <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}

export default CartPage;
