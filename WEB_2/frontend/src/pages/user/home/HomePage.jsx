import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCategories, getProducts } from "../../../services/productService";
import { addToCart } from "../../../services/cartService";
import Navbar from "../../../components/layout/Navbar";
import Footer from "../../../components/layout/Footer";
import { notifyCartChanged, showToast } from "../../../services/shopConfigService";
import { fetchBanners } from "../../../services/commerceService";
import "./HomePage.css";

const SPORT_BANNERS = [
  {
    id: "s1",
    imageUrl: "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1920&q=80",
    link: "/products",
    title: "Giày Training",
    subtitle: "SẴN SÀNG BỨT PHÁ",
    desc: "Trang bị tốt hơn, chinh phục mọi thách thức",
  },
  {
    id: "s2",
    imageUrl: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=1920&q=80",
    link: "/products",
    title: "Bộ Sưu Tập Mới",
    subtitle: "NEW SEASON DROP",
    desc: "Thời trang thể thao phong cách, hiệu suất đỉnh cao",
  },
  {
    id: "s3",
    imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920&q=80",
    link: "/products?sale=true",
    title: "Sale Mùa Hè",
    subtitle: "UP TO 50% OFF",
    desc: "Ưu đãi giới hạn trên hàng ngàn sản phẩm thể thao",
  },
];

function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [heroBanners, setHeroBanners] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = heroBanners.length
    ? heroBanners.map((b, i) => ({ ...SPORT_BANNERS[i % SPORT_BANNERS.length], ...b }))
    : SPORT_BANNERS;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const loadProducts = async () => {
    try {
      const [res, categoryRes] = await Promise.all([getProducts(), getCategories()]);
      setProducts(res.data.slice(0, 4));
      setCategories(categoryRes.data || []);
    } catch (error) {
      console.error("Lỗi lấy sản phẩm nổi bật:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (productId) => {
    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      showToast("Vui lòng đăng nhập trước khi mua hàng!", "error");
      return;
    }
    try {
      await addToCart(productId, 1);
      notifyCartChanged();
      showToast("Đã thêm sản phẩm vào giỏ hàng");
    } catch {
      showToast("Thêm vào giỏ hàng thất bại!", "error");
    }
  };

  useEffect(() => {
    loadProducts();
    fetchBanners()
      .then(({ data }) => {
        setHeroBanners(data.filter((item) => item.position === "HERO"));
        setCampaigns(data.filter((item) => item.position !== "HERO"));
      })
      .catch(console.error);
  }, []);

  const SPORT_CATEGORIES = [
    { icon: "fa-shoe-prints", label: "Giày Thể Thao", color: "#FF6B00" },
    { icon: "fa-shirt", label: "Quần Áo Gym", color: "#00D4FF" },
    { icon: "fa-futbol", label: "Bóng Đá", color: "#00C853" },
    { icon: "fa-dumbbell", label: "Dụng Cụ Gym", color: "#FF6B00" },
    { icon: "fa-person-swimming", label: "Bơi Lội", color: "#00D4FF" },
    { icon: "fa-backpack", label: "Balo & Túi", color: "#FFD700" },
  ];

  return (
    <div className="sportzone-home">
      <Navbar />

      <main>
        {/* ===== HERO SLIDER ===== */}
        <section className="hero-slider">
          <div className="slider-container">
            {slides.map((slide, index) => (
              <Link
                to={slide.link || "/products"}
                key={slide.id || index}
                className={`slide ${index === currentSlide ? "active" : ""}`}
                style={{ backgroundImage: `url('${slide.imageUrl}')` }}
                aria-label={slide.title || `Banner ${index + 1}`}
              >
                {/* Hero Content */}
                <div className="slide-content">
                  <span className="kicker">{slide.subtitle || "SPORTZONE"}</span>
                  <h1>{slide.title || "Bứt phá cùng SportZone"}</h1>
                  <p>{slide.desc || "Trang bị tốt hơn, chinh phục mọi thách thức"}</p>
                  <span className="slide-cta">
                    Mua ngay <i className="fa-solid fa-arrow-right"></i>
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="slider-nav">
            <button onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}>
              <i className="fa-solid fa-chevron-left"></i>
            </button>
            <button onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}>
              <i className="fa-solid fa-chevron-right"></i>
            </button>
          </div>

          <div className="slider-dots">
            {slides.map((_, index) => (
              <div
                key={index}
                className={`dot ${index === currentSlide ? "active" : ""}`}
                onClick={() => setCurrentSlide(index)}
              />
            ))}
          </div>
        </section>

        {/* ===== FEATURES STRIP ===== */}
        <section className="features-strip">
          <div className="container">
            <div className="row g-0">
              {[
                { icon: "fa-truck-fast", title: "Giao Hàng Nhanh", desc: "Miễn phí đơn từ 500K" },
                { icon: "fa-shield-halved", title: "Bảo Hành Chính Hãng", desc: "12 tháng toàn diện" },
                { icon: "fa-rotate-left", title: "Đổi Trả Dễ Dàng", desc: "30 ngày không cần lý do" },
                { icon: "fa-headset", title: "Hỗ Trợ 24/7", desc: "Tư vấn chuyên nghiệp" },
              ].map((f) => (
                <div className="col-6 col-md-3" key={f.title}>
                  <div className="feature-item">
                    <div className="feature-icon">
                      <i className={`fa-solid ${f.icon}`}></i>
                    </div>
                    <div className="feature-text">
                      <h6>{f.title}</h6>
                      <p>{f.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== SPORT CATEGORIES ===== */}
        <section className="section" style={{ background: "#0a0a0a", paddingBottom: "40px" }}>
          <div className="container">
            <span className="section-kicker d-block text-center">DANH MỤC</span>
            <h2 className="section-title">Khám Phá Thể Thao</h2>
            <div className="row g-3 justify-content-center">
              {categories.length > 0
                ? categories.slice(0, 6).map((cat, i) => (
                    <div className="col-4 col-md-2" key={cat.id}>
                      <Link
                        to={`/products?category=${cat.id}`}
                        style={{ textDecoration: "none", display: "block", textAlign: "center" }}
                      >
                        <div
                          style={{
                            width: "80px",
                            height: "80px",
                            borderRadius: "50%",
                            background: "#1a1a1a",
                            border: "2px solid #2a2a2a",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 12px",
                            fontSize: "1.6rem",
                            color: SPORT_CATEGORIES[i % SPORT_CATEGORIES.length]?.color || "#FF6B00",
                            transition: "all 0.3s",
                          }}
                          className="cat-circle"
                        >
                          <i className={`fa-solid ${SPORT_CATEGORIES[i % SPORT_CATEGORIES.length]?.icon || "fa-tag"}`}></i>
                        </div>
                        <span
                          style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 700,
                            fontSize: "0.82rem",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            color: "#ccc",
                          }}
                        >
                          {cat.name}
                        </span>
                      </Link>
                    </div>
                  ))
                : SPORT_CATEGORIES.map((cat) => (
                    <div className="col-4 col-md-2" key={cat.label}>
                      <Link to="/products" style={{ textDecoration: "none", display: "block", textAlign: "center" }}>
                        <div
                          style={{
                            width: "80px",
                            height: "80px",
                            borderRadius: "50%",
                            background: "#1a1a1a",
                            border: "2px solid #2a2a2a",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 12px",
                            fontSize: "1.6rem",
                            color: cat.color,
                            transition: "all 0.3s",
                          }}
                        >
                          <i className={`fa-solid ${cat.icon}`}></i>
                        </div>
                        <span
                          style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 700,
                            fontSize: "0.82rem",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            color: "#ccc",
                          }}
                        >
                          {cat.label}
                        </span>
                      </Link>
                    </div>
                  ))}
            </div>
          </div>
        </section>

        {/* ===== CAMPAIGNS / PROMOTIONS ===== */}
        <section className="section campaign-section">
          <div className="container">
            <div className="campaign-heading">
              <div>
                <span className="section-kicker">ƯU ĐÃI HOT</span>
                <h2>Khuyến Mãi Thể Thao Đặc Biệt</h2>
                <p>Đừng bỏ lỡ những ưu đãi giới hạn dành riêng cho dân thể thao</p>
              </div>
              <Link to="/vouchers">
                Xem tất cả <i className="fa-solid fa-arrow-right"></i>
              </Link>
            </div>

            {campaigns.length > 0 ? (
              <div className="campaign-grid">
                {campaigns.slice(0, 3).map((campaign, index) => (
                  <Link
                    to={campaign.link || "/products"}
                    className={`campaign-card ${campaign.featured || index === 0 ? "campaign-large" : ""}`}
                    key={campaign.id}
                  >
                    <img src={campaign.imageUrl} alt={campaign.title} />
                    <div className="campaign-content">
                      <span>{campaign.label || "KHUYẾN MÃI"}</span>
                      <h3>{campaign.title}</h3>
                      <p>{campaign.description}</p>
                      {index === 0 && (
                        <b>
                          Mua ngay <i className="fa-solid fa-arrow-right"></i>
                        </b>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="campaign-grid">
                {[
                  {
                    img: "https://images.unsplash.com/photo-1576678927484-cc907957088c?w=800&q=80",
                    label: "SALE -40%",
                    title: "Giày Running 2025",
                    desc: "Siêu nhẹ, siêu bền - dành cho runner chuyên nghiệp",
                    large: true,
                  },
                  {
                    img: "https://images.unsplash.com/photo-1548690312-e3b507d8c110?w=600&q=80",
                    label: "MỚI",
                    title: "Bộ Gym Premium",
                    desc: "Chất liệu co giãn 4 chiều",
                  },
                  {
                    img: "https://images.unsplash.com/photo-1510894347713-fc3dc6166ef5?w=600&q=80",
                    label: "HOT",
                    title: "Dụng Cụ Tập Luyện",
                    desc: "Đầy đủ thiết bị cho home gym",
                  },
                ].map((item, i) => (
                  <Link
                    to="/products"
                    key={i}
                    className={`campaign-card ${item.large ? "campaign-large" : ""}`}
                  >
                    <img src={item.img} alt={item.title} />
                    <div className="campaign-content">
                      <span>{item.label}</span>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                      {item.large && (
                        <b>
                          Xem ngay <i className="fa-solid fa-arrow-right"></i>
                        </b>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ===== FEATURED PRODUCTS ===== */}
        <section className="section products-section" style={{ background: "#080808" }}>
          <div className="container">
            <span className="section-kicker d-block text-center">SẢN PHẨM NỔI BẬT</span>
            <h2 className="section-title">Sản phẩm nổi bật</h2>
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border" style={{ color: "#FF6B00" }} role="status">
                  <span className="visually-hidden">Đang tải...</span>
                </div>
              </div>
            ) : (
              <div className="grid-2">
                {categories.length > 0
                  ? categories.slice(0, 4).map((category) => (
                      <Link
                        to={`/products?category=${category.id}`}
                        className="card product-card category-showcase"
                        key={category.id}
                        style={{ textDecoration: "none" }}
                      >
                        <div className="card-image-wrap">
                          <img
                            src={
                              category.imageUrl ||
                              "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80"
                            }
                            alt={category.name}
                          />
                        </div>
                        <div className="card-overlay">
                          <span>KHÁM PHÁ</span>
                          <h3>{category.name}</h3>
                          <p>{category.description || "Sản phẩm thể thao chất lượng cao"}</p>
                          <b>
                            Xem sản phẩm <i className="fa-solid fa-arrow-right"></i>
                          </b>
                        </div>
                      </Link>
                    ))
                  : [
                      {
                        name: "Giày Thể Thao",
                        img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80",
                        desc: "Đa dạng mẫu mã, phong cách",
                      },
                      {
                        name: "Quần Áo Gym",
                        img: "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80",
                        desc: "Vải kỹ thuật cao cấp",
                      },
                      {
                        name: "Dụng Cụ Tập",
                        img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80",
                        desc: "Thiết bị gym chuyên nghiệp",
                      },
                      {
                        name: "Phụ Kiện Sport",
                        img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
                        desc: "Hoàn thiện bộ trang phục",
                      },
                    ].map((item) => (
                      <Link to="/products" className="card product-card category-showcase" key={item.name} style={{ textDecoration: "none" }}>
                        <div className="card-image-wrap">
                          <img src={item.img} alt={item.name} />
                        </div>
                        <div className="card-overlay">
                          <span>KHÁM PHÁ</span>
                          <h3>{item.name}</h3>
                          <p>{item.desc}</p>
                          <b>
                            Xem ngay <i className="fa-solid fa-arrow-right"></i>
                          </b>
                        </div>
                      </Link>
                    ))}
              </div>
            )}
          </div>
        </section>

        {/* ===== APP BANNER ===== */}
        <section className="section app-banner-section">
          <div className="container">
            <div className="card-horizontal">
              <div className="card-image">
                <img
                  src="https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=800&q=80"
                  alt="SportZone App"
                />
              </div>
              <div className="card-content">
                <span
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    letterSpacing: "0.25em",
                    textTransform: "uppercase",
                    color: "#FF6B00",
                    marginBottom: "8px",
                    display: "block",
                  }}
                >
                  APP THÀNH VIÊN
                </span>
                <h2>
                  Ứng Dụng <span>SportZone</span>
                </h2>
                <p>Đặt hàng nhanh, theo dõi đơn hàng, nhận ưu đãi độc quyền mỗi ngày</p>
                <a href="#" className="btn btn-primary">
                  <i className="fa-brands fa-google-play me-2"></i>Tải Ngay
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ===== STORE LOCATOR ===== */}
        <section className="section store-locator-section">
          <div className="container">
            <div className="card-horizontal reversed">
              <div className="card-image">
                <img
                  src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&q=80"
                  alt="SportZone Showroom"
                />
              </div>
              <div className="card-content">
                <span
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    letterSpacing: "0.25em",
                    textTransform: "uppercase",
                    color: "#FF6B00",
                    marginBottom: "8px",
                    display: "block",
                  }}
                >
                  SHOWROOM
                </span>
                <h2>
                  SportZone <span>Gần Bạn</span>
                </h2>
                <p>Hơn 50 showroom trên toàn quốc, trải nghiệm trực tiếp sản phẩm thể thao cao cấp</p>
                <a href="#" className="btn btn-primary">
                  <i className="fa-solid fa-location-dot me-2"></i>Tìm Showroom
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ===== FOOTER ===== */}
      <Footer />
    </div>
  );
}

export default HomePage;
