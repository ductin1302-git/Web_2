import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { addToWishlist, getWishlist, removeFromWishlist } from "../../../services/authService";
import { addToCart } from "../../../services/cartService";
import { fetchBanners } from "../../../services/commerceService";
import { getCategories, getProducts } from "../../../services/productService";
import { notifyCartChanged, showToast } from "../../../services/shopConfigService";
import UserLayout from "../../../layouts/UserLayout";
import "./ProductListPage.css";

const fallbackBanner =
  "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1920&q=80";
const fallbackProduct =
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700&q=80";

const PRICE_MIN = 0;
const PRICE_MAX = 5000000;

const getProductName = (product) => product.name || product.productName || "Sản phẩm";

function ProductListPage() {
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlist, setWishlist] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [pageBanner, setPageBanner] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryId = searchParams.get("category") || "all";
  const saleOnly = searchParams.get("sale") === "true";
  const keyword = searchParams.get("q") || "";
  const urlPriceMin = Number(searchParams.get("pmin") ?? PRICE_MIN);
  const urlPriceMax = Number(searchParams.get("pmax") ?? PRICE_MAX);

  // Local slider state (decouple from URL while dragging)
  const [sliderMin, setSliderMin] = useState(urlPriceMin);
  const [sliderMax, setSliderMax] = useState(urlPriceMax);
  const debounceRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [productResponse, categoryResponse] = await Promise.all([
          getProducts(),
          getCategories().catch(() => ({ data: [] })),
        ]);
        setAllProducts(Array.isArray(productResponse.data) ? productResponse.data : []);
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
      } catch (error) {
        console.error("Không tải được danh sách sản phẩm:", error);
        showToast("Không tải được danh sách sản phẩm.", "error");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    fetchBanners()
      .then(({ data }) =>
        setPageBanner(
          data.find((banner) => banner.position === "PRODUCT_PAGE") ||
            data.find((banner) => banner.position === "CONTENT") ||
            null,
        ),
      )
      .catch(() => setPageBanner(null));
  }, []);

  useEffect(() => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) return;
    getWishlist(userId)
      .then((response) => setWishlist(new Set(response.data || [])))
      .catch(() => setWishlist(new Set()));
  }, []);

  const products = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return allProducts.filter((product) => {
      const productCategory = String(product.categoryId || product.category || "");
      const price = Number(product.price || 0);
      const matchesCategory = categoryId === "all" || productCategory === categoryId;
      const matchesSale = !saleOnly || Number(product.originalPrice || 0) > price;
      const matchesPrice = price >= urlPriceMin && price <= urlPriceMax;
      const matchesKeyword =
        !normalizedKeyword ||
        getProductName(product).toLowerCase().includes(normalizedKeyword) ||
        String(product.description || product.discription || "").toLowerCase().includes(normalizedKeyword);
      return matchesCategory && matchesSale && matchesPrice && matchesKeyword;
    });
  }, [allProducts, categoryId, urlPriceMin, urlPriceMax, saleOnly, keyword]);

  const updateFilter = (key, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (!value || value === "all" || value === "") nextParams.delete(key);
    else nextParams.set(key, value);
    setSearchParams(nextParams);
  };

  const resetFilters = () => {
    setSliderMin(PRICE_MIN);
    setSliderMax(PRICE_MAX);
    setSearchParams({});
  };

  // Debounced price URL update
  const commitPrice = (min, max) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const nextParams = new URLSearchParams(searchParams);
      if (min <= PRICE_MIN) nextParams.delete("pmin"); else nextParams.set("pmin", String(min));
      if (max >= PRICE_MAX) nextParams.delete("pmax"); else nextParams.set("pmax", String(max));
      setSearchParams(nextParams);
    }, 300);
  };

  const handleMinSlider = (e) => {
    const val = Math.min(Number(e.target.value), sliderMax - 50000);
    setSliderMin(val);
    commitPrice(val, sliderMax);
  };

  const handleMaxSlider = (e) => {
    const val = Math.max(Number(e.target.value), sliderMin + 50000);
    setSliderMax(val);
    commitPrice(sliderMin, val);
  };

  // Sync from URL when reset externally
  useEffect(() => {
    setSliderMin(urlPriceMin);
    setSliderMax(urlPriceMax);
  }, [urlPriceMin, urlPriceMax]);

  const handleAddToCart = async (event, product) => {
    event.preventDefault();
    event.stopPropagation();

    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      showToast("Vui lòng đăng nhập trước khi mua hàng!", "error");
      return;
    }

    try {
      await addToCart(product.id, 1);
      notifyCartChanged();
      showToast(`Đã thêm ${getProductName(product)} vào giỏ hàng`);
    } catch (error) {
      console.error(error);
      showToast("Thêm vào giỏ hàng thất bại!", "error");
    }
  };

  const handleToggleWishlist = async (event, productId) => {
    event.preventDefault();
    event.stopPropagation();

    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      showToast("Vui lòng đăng nhập để lưu sản phẩm yêu thích!", "error");
      return;
    }

    try {
      if (wishlist.has(productId)) {
        await removeFromWishlist(userId, productId);
        setWishlist((current) => {
          const next = new Set(current);
          next.delete(productId);
          return next;
        });
        showToast("Đã bỏ yêu thích");
      } else {
        await addToWishlist(userId, productId);
        setWishlist((current) => new Set(current).add(productId));
        showToast("Đã thêm vào yêu thích");
      }
    } catch (error) {
      console.error(error);
      showToast("Không thể cập nhật yêu thích", "error");
    }
  };

  return (
    <UserLayout>
      <main className="catalog-page">
        <section
          className="catalog-hero"
          style={{ backgroundImage: `url("${pageBanner?.imageUrl || fallbackBanner}")` }}
        >
          <div className="catalog-hero-content">
            <span>SportZone Catalog</span>
            <h1>Sản phẩm thể thao</h1>
            <p>Chọn giày, trang phục và phụ kiện phù hợp cho lịch tập, sân đấu và nhịp sống mỗi ngày.</p>
          </div>
        </section>

        <section className="catalog-shell">
          <aside className="catalog-filter">
            <div className="filter-block">
              <label>Tìm kiếm</label>
              <div className="catalog-search">
                <i className="fa-solid fa-magnifying-glass" />
                <input
                  value={keyword}
                  onChange={(event) => updateFilter("q", event.target.value)}
                  placeholder="Tên sản phẩm, mô tả..."
                />
              </div>
            </div>

            <div className="filter-block">
              <label>Danh mục</label>
              <button className={categoryId === "all" && !saleOnly ? "active" : ""} onClick={resetFilters}>
                Tất cả sản phẩm
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  className={categoryId === String(category.id) ? "active" : ""}
                  onClick={() => updateFilter("category", String(category.id))}
                >
                  {category.name}
                </button>
              ))}
              <button
                className={saleOnly ? "active sale" : "sale"}
                onClick={() => updateFilter("sale", saleOnly ? "" : "true")}
              >
                <i className="fa-solid fa-tags" />
                Sản phẩm giảm giá
              </button>
            </div>

            <div className="filter-block">
              <label>Mức giá</label>
              <div className="price-slider-wrap">
                <div className="price-slider-display">
                  <span>{sliderMin.toLocaleString("vi-VN")}đ</span>
                  <span className="price-slider-sep">—</span>
                  <span>{sliderMax >= PRICE_MAX ? "5.000.000đ+" : sliderMax.toLocaleString("vi-VN") + "đ"}</span>
                </div>
                <div className="price-slider-track-wrap">
                  <div
                    className="price-slider-fill"
                    style={{
                      left: `${(sliderMin / PRICE_MAX) * 100}%`,
                      width: `${((sliderMax - sliderMin) / PRICE_MAX) * 100}%`,
                    }}
                  />
                  <input
                    type="range"
                    className="price-range-input price-range-min"
                    min={PRICE_MIN}
                    max={PRICE_MAX}
                    step={50000}
                    value={sliderMin}
                    onChange={handleMinSlider}
                  />
                  <input
                    type="range"
                    className="price-range-input price-range-max"
                    min={PRICE_MIN}
                    max={PRICE_MAX}
                    step={50000}
                    value={sliderMax}
                    onChange={handleMaxSlider}
                  />
                </div>
                <div className="price-slider-labels">
                  <span>0đ</span>
                  <span>5.000.000đ</span>
                </div>
              </div>
            </div>
          </aside>

          <section className="catalog-results">
            <div className="catalog-toolbar">
              <div>
                <span>{products.length} sản phẩm</span>
                <h2>{saleOnly ? "Đang giảm giá" : "Danh sách sản phẩm"}</h2>
              </div>
              {(keyword || categoryId !== "all" || saleOnly || urlPriceMin > PRICE_MIN || urlPriceMax < PRICE_MAX) && (
                <button onClick={resetFilters}>Xóa bộ lọc</button>
              )}
            </div>

            {loading ? (
              <div className="catalog-empty">Đang tải sản phẩm...</div>
            ) : products.length === 0 ? (
              <div className="catalog-empty">
                <i className="fa-solid fa-box-open" />
                <h3>Không tìm thấy sản phẩm phù hợp</h3>
                <p>Hãy thử đổi danh mục, mức giá hoặc từ khóa tìm kiếm.</p>
                <button onClick={resetFilters}>Xem tất cả</button>
              </div>
            ) : (
              <div className="catalog-grid">
                {products.map((product) => {
                  const price = Number(product.price || 0);
                  const originalPrice = Number(product.originalPrice || 0);
                  const hasDiscount = originalPrice > price;
                  const stock = Number(product.quantity ?? product.availability ?? 0);
                  const outOfStock = stock <= 0;
                  const discount = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

                  return (
                    <Link className="catalog-card" to={`/products/${product.id}`} key={product.id}>
                      <button
                        className={`catalog-wishlist ${wishlist.has(product.id) ? "active" : ""}`}
                        onClick={(event) => handleToggleWishlist(event, product.id)}
                        type="button"
                      >
                        <i className={wishlist.has(product.id) ? "fa-solid fa-heart" : "fa-regular fa-heart"} />
                      </button>
                      {hasDiscount && <span className="catalog-sale-badge">-{discount}%</span>}
                      <div className="catalog-image">
                        <img
                          src={product.imageUrl || fallbackProduct}
                          alt={getProductName(product)}
                          onError={(event) => {
                            event.currentTarget.src = fallbackProduct;
                          }}
                        />
                        {outOfStock && <b>Hết hàng</b>}
                      </div>
                      <div className="catalog-card-body">
                        <h3>{getProductName(product)}</h3>
                        <p>{product.description || product.discription || "Sản phẩm thể thao chất lượng cao."}</p>
                        <div className="catalog-price">
                          <strong>{price.toLocaleString("vi-VN")}đ</strong>
                          {hasDiscount && <del>{originalPrice.toLocaleString("vi-VN")}đ</del>}
                        </div>
                        <div className="catalog-actions">
                          <span>Xem chi tiết</span>
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={(event) => handleAddToCart(event, product)}
                          >
                            <i className="fa-solid fa-cart-shopping" />
                          </button>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </section>
      </main>
    </UserLayout>
  );
}

export default ProductListPage;
