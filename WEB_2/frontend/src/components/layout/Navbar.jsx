import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { logout, getUnreadNotificationCount } from "../../services/authService";
import "../../pages/user/home/HomePage.css";
import { getCart } from "../../services/cartService";

const NAV_LINKS = [
  { to: "/products", label: "Sản phẩm" },
  { to: "/vouchers", label: "Khuyến mãi" },
  { to: "/about", label: "Về chúng tôi" },
  { to: "/news", label: "Tin tức" },
  { to: "/support", label: "Hỗ trợ" },
];

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = sessionStorage.getItem("token");
  const email = sessionStorage.getItem("email");
  const userId = sessionStorage.getItem("userId");

  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const lastScrollY = useRef(0);

  useEffect(() => {
    const header = document.getElementById("sportzone-header");
    if (!header) return;
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const y = window.scrollY;
          header.classList.toggle("scrolled", y > 50);

          if (y > lastScrollY.current && y > 100) {
            header.classList.add("header-hidden");
          } else if (y < lastScrollY.current) {
            header.classList.remove("header-hidden");
          }

          lastScrollY.current = y <= 0 ? 0 : y;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const refreshCart = () =>
      getCart()
        .then((response) => setCartCount((response.data || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)))
        .catch(() => setCartCount(0));

    const refreshNotifs = () => {
      if (!userId) return;
      getUnreadNotificationCount(userId)
        .then((response) => setUnreadCount(response.data))
        .catch(() => setUnreadCount(0));
    };

    const onToast = (event) => {
      setToast(event.detail);
      setTimeout(() => setToast(null), 2600);
    };

    refreshCart();
    refreshNotifs();
    const notifInterval = window.setInterval(refreshNotifs, 30000);
    window.addEventListener("cart-updated", refreshCart);
    window.addEventListener("notifications-updated", refreshNotifs);
    window.addEventListener("app-toast", onToast);

    return () => {
      window.clearInterval(notifInterval);
      window.removeEventListener("cart-updated", refreshCart);
      window.removeEventListener("notifications-updated", refreshNotifs);
      window.removeEventListener("app-toast", onToast);
    };
  }, [userId]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path) => (path === "/" ? location.pathname === "/" : location.pathname.startsWith(path));

  return (
    <div className="highlands-home highlands-header-wrapper">
      <header id="sportzone-header">
        <div className="header-container">
          <Link to="/" className="nav-logo" aria-label="SportZone trang chủ">
            <span className="nav-logo-icon"><i className="fa-solid fa-bolt" /></span>
            <span className="nav-logo-text">Sport<span>Zone</span></span>
          </Link>

          <nav className="nav-links" aria-label="Điều hướng chính">
            {NAV_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} className={`nav-link${isActive(to) ? " nav-link--active" : ""}`}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="nav-tools-group">
            <Link to="/wishlist" className="nav-tool-btn" aria-label="Yêu thích">
              <i className="fa-regular fa-heart" />
            </Link>

            {token && (
              <Link to="/notifications" className="nav-tool-btn" aria-label="Thông báo">
                <i className="fa-regular fa-bell" />
                {unreadCount > 0 && <span className="nav-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
              </Link>
            )}

            {token ? (
              <div className="nav-account-dropdown">
                <button type="button" className="nav-tool-btn nav-account-btn" onClick={() => navigate("/profile")}>
                  <i className="fa-regular fa-user" />
                  <span className="nav-account-name">{email?.split("@")[0] || "Tài khoản"}</span>
                </button>
                <div className="nav-dropdown-menu">
                  <Link to="/profile"><i className="fa-regular fa-id-badge" /> Hồ sơ cá nhân</Link>
                  <Link to="/profile?tab=settings"><i className="fa-solid fa-gear" /> Cài đặt tài khoản</Link>
                  <Link to="/orders"><i className="fa-solid fa-bag-shopping" /> Lịch sử đơn hàng</Link>
                  <Link to="/wishlist"><i className="fa-regular fa-heart" /> Sản phẩm yêu thích</Link>
                  <Link to="/vouchers"><i className="fa-solid fa-ticket" /> Ví voucher</Link>
                  <Link to="/notifications"><i className="fa-regular fa-bell" /> Thông báo</Link>
                  <button onClick={handleLogout} className="logout-action"><i className="fa-solid fa-arrow-right-from-bracket" /> Đăng xuất</button>
                </div>
              </div>
            ) : (
              <Link to="/login" className="nav-tool-btn nav-login-btn">
                <i className="fa-regular fa-user" /> Đăng nhập
              </Link>
            )}

            <Link to="/cart" className="nav-tool-btn nav-cart-btn" aria-label="Giỏ hàng">
              <i className="fa-solid fa-bag-shopping" />
              <span className="cart-text">Giỏ hàng</span>
              {cartCount > 0 && <span className="nav-badge cart-badge">{cartCount > 99 ? "99+" : cartCount}</span>}
            </Link>
          </div>

          <button
            className="nav-burger"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            <span className={`nav-burger-line ${mobileOpen ? "open" : ""}`} />
          </button>
        </div>

        <div className={`nav-mobile-drawer ${mobileOpen ? "open" : ""}`}>
          <div className="nav-mobile-inner">
            {NAV_LINKS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`nav-mobile-link${isActive(to) ? " active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </Link>
            ))}

            <div className="nav-mobile-divider" />

            {!token ? (
              <Link to="/login" className="nav-mobile-link accent" onClick={() => setMobileOpen(false)}>
                <i className="fa-solid fa-right-to-bracket me-2" />Đăng nhập
              </Link>
            ) : (
              <>
                <Link to="/profile" className="nav-mobile-link" onClick={() => setMobileOpen(false)}>
                  <i className="fa-solid fa-circle-user me-2" />Hồ sơ cá nhân
                </Link>
                <Link to="/profile?tab=settings" className="nav-mobile-link" onClick={() => setMobileOpen(false)}>
                  <i className="fa-solid fa-gear me-2" />Cài đặt tài khoản
                </Link>
                <Link to="/orders" className="nav-mobile-link" onClick={() => setMobileOpen(false)}>
                  <i className="fa-solid fa-bag-shopping me-2" />Lịch sử đơn hàng
                </Link>
                <Link to="/wishlist" className="nav-mobile-link" onClick={() => setMobileOpen(false)}>
                  <i className="fa-regular fa-heart me-2" />Sản phẩm yêu thích
                </Link>
                <Link to="/vouchers" className="nav-mobile-link" onClick={() => setMobileOpen(false)}>
                  <i className="fa-solid fa-ticket me-2" />Ví voucher
                </Link>
                <button className="nav-mobile-link danger" onClick={() => { handleLogout(); setMobileOpen(false); }}>
                  <i className="fa-solid fa-right-from-bracket me-2" />Đăng xuất
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {toast && (
        <div className={`app-toast ${toast.type === "error" ? "error" : ""}`}>
          <i className={`fa-solid ${toast.type === "error" ? "fa-circle-xmark" : "fa-circle-check"}`} />
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default Navbar;
