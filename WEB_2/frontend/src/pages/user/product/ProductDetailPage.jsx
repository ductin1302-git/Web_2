import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { addToCart } from "../../../services/cartService";
import { addToWishlist, getWishlist, removeFromWishlist } from "../../../services/authService";
import { getProductById, getProducts, getProductVariants } from "../../../services/productService";
import { getRecommendationsByProduct, saveRecommendation } from "../../../services/recommendationService";
import { notifyCartChanged, setCartItemMeta, showToast } from "../../../services/shopConfigService";
import { fetchVouchers } from "../../../services/commerceService";
import UserLayout from "../../../layouts/UserLayout";
import "./ProductDetailPage.css";

const FALLBACK_PRODUCT_IMAGE = "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=700";

const getProductCategoryKey = (item) => String(item?.categoryId || item?.category || "").trim();

const getProductName = (item) => item?.name || item?.productName || "Sản phẩm";

const getProductPrice = (item) => Number(item?.price || 0);

const getRelatedProducts = (currentProduct, allProducts) => {
  const currentId = String(currentProduct?.id || "");
  const categoryKey = getProductCategoryKey(currentProduct);

  const candidates = (allProducts || []).filter((item) => String(item?.id) !== currentId);
  const matched = candidates
    .filter((item) => categoryKey && getProductCategoryKey(item) === categoryKey)
    .sort((left, right) => {
      const leftSameCategory = getProductCategoryKey(left) === categoryKey ? 1 : 0;
      const rightSameCategory = getProductCategoryKey(right) === categoryKey ? 1 : 0;
      const leftFeatured = left.featured || left.bestSeller ? 1 : 0;
      const rightFeatured = right.featured || right.bestSeller ? 1 : 0;
      return rightSameCategory - leftSameCategory || rightFeatured - leftFeatured;
    });

  const fallback = candidates.filter((item) => !matched.some((related) => related.id === item.id));
  return [...matched, ...fallback].slice(0, 4);
};

function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [wishlist, setWishlist] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [sizes, setSizes] = useState([]);
  const [selectedSize, setSelectedSize] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImageUrl, setReviewImageUrl] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [vouchers, setVouchers] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const productResponse = await getProductById(id);
        const loadedProduct = productResponse.data;
        setProduct(loadedProduct);

        const variants = (await getProductVariants(loadedProduct.id)).data || [];
        setSizes(variants);
        setSelectedSize(variants.find((item) => Number(item.stock) > 0) || variants[0] || null);

        getRecommendationsByProduct(loadedProduct.name)
          .then((response) => setReviews(response.data || []))
          .catch((error) => console.error("Không tải được đánh giá", error));

        getProducts()
          .then((response) => {
            const products = Array.isArray(response.data) ? response.data : [];
            setRelatedProducts(getRelatedProducts(loadedProduct, products));
          })
          .catch((error) => {
            console.error("Không tải được sản phẩm liên quan", error);
            setRelatedProducts([]);
          });

        fetchVouchers()
          .then((response) => {
            const activeVouchers = (response.data || []).filter(v => v.isActive !== false);
            setVouchers(activeVouchers);
          })
          .catch((error) => console.error("Không tải được voucher", error));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    const loadWishlist = async () => {
      const userId = sessionStorage.getItem("userId");
      if (!userId) return;
      try {
        const response = await getWishlist(userId);
        setWishlist(new Set(response.data || []));
      } catch (error) {
        console.error("Lỗi lấy wishlist:", error);
      }
    };

    load();
    loadWishlist();
  }, [id]);

  const hasDiscount = product && Number(product.originalPrice) > Number(product.price);
  const selectedRegularPrice = Number(selectedSize?.price || product?.originalPrice || product?.price || 0);
  const inheritedSale = hasDiscount && selectedRegularPrice === Number(product.originalPrice) ? Number(product.price) : null;
  const selectedSalePrice = selectedSize?.salePrice && Number(selectedSize.salePrice) < selectedRegularPrice ? Number(selectedSize.salePrice) : inheritedSale;
  const currentPrice = selectedSalePrice || selectedRegularPrice;
  const maxStock = Number(selectedSize?.stock ?? product?.quantity ?? product?.availability ?? 0);
  const discountPercentage = hasDiscount ? Math.round(((Number(product.originalPrice) - Number(product.price)) / Number(product.originalPrice)) * 100) : 0;

  const handleAddToCart = async (redirect = false) => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      showToast("Vui lòng đăng nhập trước!", "error");
      navigate("/login");
      return;
    }
    if (maxStock <= 0) return showToast("Sản phẩm đã hết hàng", "error");
    if (quantity > maxStock) return showToast(`Chỉ còn ${maxStock} sản phẩm`, "error");

    try {
      await addToCart(product.id, selectedSize?.id, selectedSize?.name, selectedSize?.color, quantity, maxStock);
      setCartItemMeta(`${product.id}_${selectedSize?.id || 'default'}`, {
        size: selectedSize?.name || "Tiêu chuẩn",
        color: selectedSize?.color || "",
        sku: selectedSize?.sku || "",
        price: currentPrice,
        stock: maxStock,
      });
      notifyCartChanged();
      if (redirect) {
        navigate("/checkout");
      } else {
        showToast(`Đã thêm ${product.name} vào giỏ hàng`);
      }
    } catch (error) {
      console.error(error);
      showToast("Thêm vào giỏ hàng thất bại!", "error");
    }
  };

  const handleToggleWishlist = async () => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) return showToast("Vui lòng đăng nhập để lưu sản phẩm yêu thích!", "error");

    try {
      if (wishlist.has(product.id)) {
        await removeFromWishlist(userId, product.id);
        setWishlist((current) => {
          const next = new Set(current);
          next.delete(product.id);
          return next;
        });
        showToast("Đã bỏ yêu thích");
      } else {
        await addToWishlist(userId, product.id);
        setWishlist((current) => new Set(current).add(product.id));
        showToast("Đã thêm vào yêu thích");
      }
    } catch (error) {
      console.error(error);
      showToast("Lỗi cập nhật yêu thích", "error");
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      showToast("Vui lòng đăng nhập để đánh giá!", "error");
      return;
    }
    setSubmittingReview(true);
    try {
      const response = await saveRecommendation(userId, product.id, reviewRating, reviewComment, reviewImageUrl);
      const userName = sessionStorage.getItem("email") || "Khách";
      const newReview = { ...response.data, user: { userName } };
      setReviews([newReview, ...reviews]);
      setShowReviewForm(false);
      setReviewComment("");
      setReviewRating(5);
      showToast("Gửi đánh giá thành công!");
    } catch (error) {
      console.error(error);
      showToast("Gửi đánh giá thất bại!", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <UserLayout>
      <div className="container mt-4 mb-5">
        <button className="product-back-button" onClick={() => navigate("/products")}>
          <i className="fa-solid fa-arrow-left"></i> Quay lại danh sách sản phẩm
        </button>

        {loading ? (
          <div className="text-center my-5">
            <div className="spinner-border" style={{ color: "#FF6B00" }} role="status">
              <span className="visually-hidden">Đang tải...</span>
            </div>
          </div>
        ) : !product ? (
          <div className="alert alert-danger text-center">Sản phẩm thể thao không tồn tại!</div>
        ) : (
          <div className="product-detail-shell shadow-sm rounded-3 bg-dark">
            <div className="row g-0">
              <div className="col-md-5">
                <div className="product-gallery position-relative">
                  <div className="image-wrapper">
                    <img src={product.imageUrl || "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=700"} alt={product.name} className="product-main-image" />
                  </div>
                  <button className="btn btn-light position-absolute top-0 end-0 m-3 rounded-circle shadow-sm" style={{ width: 42, height: 42, zIndex: 10 }} onClick={handleToggleWishlist}>
                    <i className={`fa-heart fs-5 ${wishlist.has(product.id) ? "fa-solid text-danger" : "fa-regular text-secondary"}`}></i>
                  </button>
                </div>
              </div>

              <div className="col-md-7">
                <div className="product-detail-content">
                  <h1 className="product-title">{product.name}</h1>
                  <div className="product-rating">
                    <div className="stars">
                      <span>★★★★★</span>
                    </div>
                    <div className="divider"></div>
                    <div className="sold-count">{Math.floor(Math.random() * 500) + 50} Đã bán</div>
                  </div>
                  
                  <div className="shopee-price-box">
                    {selectedSalePrice && <del className="original-price">{selectedRegularPrice.toLocaleString("vi-VN")}đ</del>}
                    <div className="current-price">{currentPrice.toLocaleString("vi-VN")}đ</div>
                    {hasDiscount && <span className="discount-badge">{discountPercentage}% GIẢM</span>}
                  </div>

                  <div className="product-attributes">
                    <div className="attribute-row">
                      <div className="attr-label">Chính sách trả hàng</div>
                      <div className="attr-value">
                        <i className="fa-solid fa-rotate-left text-danger me-1"></i> Trả hàng 15 ngày 
                        <span className="text-muted ms-2 fs-7">Đổi ý miễn phí</span>
                      </div>
                    </div>
                    
                    {vouchers.length > 0 && (
                      <div className="attribute-row">
                        <div className="attr-label">Mã Giảm Giá</div>
                        <div className="attr-value d-flex flex-wrap gap-2">
                          {vouchers.slice(0, 3).map((v) => {
                            const label = v.discountType === 'PERCENTAGE' 
                              ? `Giảm ${v.discountValue}%` 
                              : `Giảm ${v.discountValue >= 1000 ? v.discountValue / 1000 + 'k' : v.discountValue}`;
                            return (
                              <div key={v.id} className="shopee-mini-voucher" title={`Đơn tối thiểu ${Number(v.minOrderValue || 0).toLocaleString()}đ`}>
                                {label}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {sizes.length > 0 && (
                      <>
                        <div className="attribute-row">
                          <div className="attr-label">Phân loại</div>
                          <div className="attr-value size-options">
                            {sizes.map((size) => {
                              const regular = Number(size.price);
                              const sale = size.salePrice && Number(size.salePrice) < regular ? Number(size.salePrice) : null;
                              const outOfStock = Number(size.stock) <= 0;
                              const btnKey = size.id || size.sku || size.name + (size.color || "");
                              const isActive = selectedSize && selectedSize.id === size.id && selectedSize.name === size.name;
                              return (
                                <button 
                                  key={btnKey} 
                                  disabled={outOfStock} 
                                  className={`shopee-variant-btn ${isActive ? "active" : ""} ${outOfStock ? "out-of-stock" : ""}`} 
                                  onClick={() => { setSelectedSize(size); setQuantity(1); }}
                                >
                                  {size.color ? `Màu ${size.color} - ` : ""}Size {size.name}
                                  {isActive && <div className="active-tick"><i className="fa-solid fa-check"></i></div>}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {selectedSize && (
                          <div className="attribute-row">
                            <div className="attr-label">Thông tin</div>
                            <div className="attr-value text-muted small d-flex flex-wrap gap-3">
                              {selectedSize.color && <div><span className="text-white">Màu sắc:</span> {selectedSize.color}</div>}
                              {selectedSize.name && <div><span className="text-white">Kích cỡ:</span> {selectedSize.name}</div>}
                              {selectedSize.sku && <div><span className="text-white">Mã SKU:</span> {selectedSize.sku}</div>}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <div className="attribute-row align-items-center">
                      <div className="attr-label">Số lượng</div>
                      <div className="attr-value d-flex align-items-center">
                        <div className="shopee-quantity-control">
                          <button onClick={() => setQuantity((value) => Math.max(1, value - 1))}>-</button>
                          <input type="number" value={quantity} min="1" max={maxStock} onChange={(event) => setQuantity(Math.max(1, Math.min(maxStock, Number(event.target.value) || 1)))} />
                          <button disabled={quantity >= maxStock} onClick={() => setQuantity((value) => Math.min(maxStock, value + 1))}>+</button>
                        </div>
                        <span className="ms-3 text-muted">{maxStock} sản phẩm có sẵn</span>
                      </div>
                    </div>
                  </div>

                  <div className="shopee-action-buttons">
                    <button className="btn-add-to-cart" disabled={maxStock <= 0} onClick={() => handleAddToCart(false)}>
                      <i className="fa-solid fa-cart-plus me-2"></i>
                      Thêm Vào Giỏ Hàng
                    </button>
                    <button className="btn-buy-now" disabled={maxStock <= 0} onClick={() => handleAddToCart(true)}>
                      Mua Ngay
                    </button>
                  </div>
                  
                  <div className="product-description-section mt-5">
                    <div className="section-title">MÔ TẢ SẢN PHẨM</div>
                    <p className="product-description">{product.description}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {product && relatedProducts.length > 0 && (
          <section className="related-products-section mt-4">
            <div className="related-products-header">
              <div>
                <span className="related-products-kicker">Gợi ý cho bạn</span>
                <h2>Sản phẩm liên quan</h2>
              </div>
              <button type="button" onClick={() => navigate("/products")}>
                Xem tất cả
              </button>
            </div>

            <div className="related-products-grid">
              {relatedProducts.map((item) => {
                const relatedHasDiscount = Number(item.originalPrice) > Number(item.price);
                const relatedDiscount = relatedHasDiscount
                  ? Math.round(((Number(item.originalPrice) - Number(item.price)) / Number(item.originalPrice)) * 100)
                  : 0;

                return (
                  <article className="related-product-card" key={item.id}>
                    <button
                      type="button"
                      className="related-product-image"
                      onClick={() => navigate(`/products/${item.id}`)}
                    >
                      {relatedHasDiscount && <span>-{relatedDiscount}%</span>}
                      <img
                        src={item.imageUrl || FALLBACK_PRODUCT_IMAGE}
                        alt={getProductName(item)}
                        onError={(event) => {
                          event.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                        }}
                      />
                    </button>

                    <div className="related-product-body">
                      <button
                        type="button"
                        className="related-product-name"
                        onClick={() => navigate(`/products/${item.id}`)}
                      >
                        {getProductName(item)}
                      </button>
                      <p>{item.description || "Sản phẩm thể thao chất lượng cao"}</p>
                      <div className="related-product-price-row">
                        <strong>{getProductPrice(item).toLocaleString("vi-VN")}đ</strong>
                        {relatedHasDiscount && (
                          <del>{Number(item.originalPrice).toLocaleString("vi-VN")}đ</del>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {product && (
          <div className="product-reviews-section mt-4 bg-dark rounded-3 shadow-sm p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="section-title mb-0">ĐÁNH GIÁ SẢN PHẨM</div>
              <button className="btn btn-outline-danger btn-sm px-4 rounded-1" onClick={() => setShowReviewForm(!showReviewForm)}>
                 {showReviewForm ? "Hủy" : "Viết đánh giá"}
              </button>
            </div>
            
            {showReviewForm && (
              <form onSubmit={handleSubmitReview} className="p-4 mb-4" style={{ background: "#1a1a1a", border: "1px solid #333" }}>
                <h5 className="text-white mb-3">Gửi đánh giá của bạn</h5>
                <div className="mb-3">
                  <label className="form-label text-white">Đánh giá sao</label>
                  <select className="form-select bg-dark text-white border-secondary" value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                    <option value="5">5 Sao - Rất tốt</option>
                    <option value="4">4 Sao - Tốt</option>
                    <option value="3">3 Sao - Bình thường</option>
                    <option value="2">2 Sao - Kém</option>
                    <option value="1">1 Sao - Rất kém</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label text-white">Bình luận</label>
                  <textarea className="form-control bg-dark text-white border-secondary" rows="3" required value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Nhập bình luận của bạn về sản phẩm..."></textarea>
                </div>
                <button type="submit" className="btn btn-danger px-4 rounded-1" disabled={submittingReview}>
                  {submittingReview ? "Đang gửi..." : "Gửi đánh giá"}
                </button>
              </form>
            )}

            {reviews.length === 0 ? (
              <div className="text-center py-5">
                <div className="rounded-circle d-inline-flex align-items-center justify-content-center" style={{ width: 96, height: 96, background: "rgba(255,107,0,.1)", color: "#FF6B00", fontSize: "2.6rem" }}>
                  <i className="fa-regular fa-star"></i>
                </div>
                <p className="text-muted mt-3">Chưa có đánh giá</p>
              </div>
            ) : (
              <div className="reviews-list">
                {reviews.map((review) => (
                  <div key={review.id} className="review-item border-bottom border-secondary py-3 d-flex gap-3">
                    <div className="review-avatar">
                      <div className="avatar-placeholder rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}>
                        {review.user?.userName?.charAt(0)?.toUpperCase() || "U"}
                      </div>
                    </div>
                    <div className="review-content flex-grow-1">
                      <div className="text-white mb-1" style={{ fontSize: "0.85rem" }}>{review.user?.userName || "Người dùng ẩn danh"}</div>
                      <div className="text-warning mb-2" style={{ fontSize: "0.85rem" }}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                      <div className="text-muted mb-2" style={{ fontSize: "0.8rem" }}>{review.createdAt ? new Date(review.createdAt).toLocaleDateString("vi-VN") : ""}</div>
                      <p className="mb-2 text-white">{review.comment}</p>
                      {review.imageUrl && <img src={review.imageUrl} alt="Review attachment" className="img-thumbnail rounded-0" style={{ maxHeight: 100, border: "none" }} />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </UserLayout>
  );
}

export default ProductDetailPage;
