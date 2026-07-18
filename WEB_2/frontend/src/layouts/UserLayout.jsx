import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { applyThemeMode, getThemeMode } from "../services/shopConfigService";

function UserLayout({ children }) {
  const location = useLocation();
  const isHeroPage = ["/", "/about", "/news", "/vouchers", "/wishlist", "/products"].includes(location.pathname);

  useEffect(() => {
    applyThemeMode(getThemeMode());
    const syncTheme = (event) => applyThemeMode(event.detail?.mode || getThemeMode());
    window.addEventListener("theme-mode-updated", syncTheme);
    return () => window.removeEventListener("theme-mode-updated", syncTheme);
  }, []);

  return (
    <div className="user-layout d-flex flex-column min-vh-100" style={{ color: "#fff", position: "relative", isolation: "isolate" }}>
      <div style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        backgroundImage: "url('https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1920&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: "blur(12px) brightness(0.25)",
        transform: "scale(1.05)"
      }}></div>
      <Navbar />
      {!isHeroPage && <div style={{ height: "110px", width: "100%", flexShrink: 0 }}></div>}
      <main className="flex-grow-1 container-fluid p-0 user-layout-content">
        {children}
      </main>
      <Footer />
    </div>
  );
}

export default UserLayout;
