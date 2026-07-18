import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { login, getUserProfile } from "../../../services/authService";
import { clearAuthSession } from "../../../utils/authSession";
import FullScreenLoader from "../../../components/common/FullScreenLoader";

function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [successLoader, setSuccessLoader] = useState(false);
  const [welcomeMessage, setWelcomeMessage] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      clearAuthSession();
      const res = await login(form);
      const { token, role, userId, username } = res.data;
      let fullName = "";
      sessionStorage.setItem("token", token);
      sessionStorage.setItem("role", role);
      sessionStorage.setItem("userId", userId);
      sessionStorage.setItem("email", username || form.username);
      sessionStorage.setItem("username", username || form.username);
      
      // Fetch profile to get fullName
      try {
        const profileRes = await getUserProfile(userId);
        const ud = profileRes.data?.userDetails || profileRes.data || {};
        fullName = `${ud.firstName || ""} ${ud.lastName || ""}`.trim();
        if (fullName) {
          sessionStorage.setItem("fullName", fullName);
        }
      } catch (err) {
        console.error("Không thể lấy thông tin profile:", err);
      }

      toast.success("Đăng nhập thành công!");
      setWelcomeMessage(`Chào mừng trở lại, ${fullName || username || form.username}!`);
      setSuccessLoader(true);

      setTimeout(() => {
        const normRole = role.toUpperCase().replace("ROLE_", "");
        const isAdmin = ["ADMIN", "SUPER_ADMIN", "STAFF", "CUSTOMER_CARE", "ORDER_STAFF", "CONTENT_STAFF"].includes(normRole);
        if (isAdmin) window.location.href = "/admin";
        else window.location.href = "/";
      }, 2500);
    } catch {
      setError("Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản và mật khẩu!");
      setLoading(false);
    }
  };

  return (
    <>
      {successLoader && <FullScreenLoader message={welcomeMessage} />}
      <div
        className="min-vh-100 d-flex align-items-center justify-content-center py-5"
        style={{
          position: "relative",
          fontFamily: "'Inter', sans-serif",
          padding: "24px",
          isolation: "isolate"
        }}
      >
      <div style={{
        position: "absolute",
        inset: 0,
        zIndex: -1,
        backgroundImage: "url('https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1920&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: "blur(12px) brightness(0.25)",
        transform: "scale(1.05)"
      }}></div>
      <div style={{ width: "100%", maxWidth: "900px", margin: "0 auto", position: "relative", zIndex: 1 }}>
        <div
          style={{
            display: "flex",
            background: "#111",
            border: "1px solid #1f1f1f",
            borderRadius: "20px",
            overflow: "hidden",
            boxShadow: "0 32px 80px rgba(0,0,0,0.7)",
          }}
        >
          {/* Left Panel */}
          <div
            style={{
              flex: 1,
              position: "relative",
              minHeight: "560px",
              display: "flex",
              alignItems: "flex-end",
              background: `linear-gradient(180deg, rgba(0,0,0,0.2), rgba(0,0,0,0.85)), url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80') center/cover`,
            }}
            className="d-none d-md-flex"
          >
            {/* Neon border accent */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "3px", background: "linear-gradient(90deg, #FF6B00, #FF9A4D)" }} />

            <div style={{ padding: "48px" }}>
              {/* Logo */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
                <div style={{ width: "36px", height: "36px", background: "#FF6B00", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i className="fa-solid fa-bolt" style={{ color: "#fff" }}></i>
                </div>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.5rem", fontWeight: 900, color: "#fff", textTransform: "uppercase" }}>
                  Sport<span style={{ color: "#FF6B00" }}>Zone</span>
                </span>
              </div>
              <h3 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "2rem", fontWeight: 900, color: "#fff", textTransform: "uppercase", margin: "0 0 12px" }}>
                Chào Mừng Trở Lại!
              </h3>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.95rem", lineHeight: 1.7, margin: 0, maxWidth: "300px" }}>
                Đăng nhập để trải nghiệm ưu đãi độc quyền và theo dõi đơn hàng thể thao của bạn.
              </p>
            </div>
          </div>

          {/* Right Form */}
          <div style={{ flex: 1, padding: "52px 48px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            {/* Mobile Logo */}
            <div className="d-flex d-md-none align-items-center gap-2 mb-4">
              <div style={{ width: "32px", height: "32px", background: "#FF6B00", borderRadius: "7px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="fa-solid fa-bolt" style={{ color: "#fff", fontSize: "0.85rem" }}></i>
              </div>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.4rem", fontWeight: 900, color: "#fff", textTransform: "uppercase" }}>
                Sport<span style={{ color: "#FF6B00" }}>Zone</span>
              </span>
            </div>

            <div style={{ marginBottom: "32px" }}>
              <h2 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "2rem", fontWeight: 900, color: "#fff", textTransform: "uppercase", margin: "0 0 4px" }}>
                Đăng Nhập
              </h2>
              <p style={{ color: "#a8a8a8", margin: 0, fontSize: "0.88rem" }}>Hệ thống thành viên & nhân viên SportZone</p>
            </div>

            {error && (
              <div style={{ background: "rgba(255,59,48,0.1)", border: "1px solid rgba(255,59,48,0.3)", borderRadius: "10px", padding: "12px 16px", marginBottom: "20px", color: "#ff6b6b", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.88rem" }}>
                <i className="fa-solid fa-circle-xmark"></i>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin}>
              {/* Username */}
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#a8a8a8", marginBottom: "8px" }}>
                  Tên đăng nhập / Email
                </label>
                <div style={{ position: "relative" }}>
                  <i className="fa-solid fa-user" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a8a8a8", fontSize: "0.9rem" }}></i>
                  <input
                    id="floatingUsername"
                    name="username"
                    type="text"
                    className="form-control text-white ps-5"
                    placeholder="Nhập tên đăng nhập hoặc email"
                    value={form.username}
                    onChange={handleChange}
                    required
                    style={{ height: "48px", background: "#1a1a1a", border: "1px solid #333", color: "#fff" }}
                  />
                </div>
              </div>

              {/* Password */}
              <div style={{ marginBottom: "24px" }}>
                <label style={{ display: "block", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#a8a8a8", marginBottom: "8px" }}>
                  Mật khẩu
                </label>
                <div style={{ position: "relative" }}>
                  <i className="fa-solid fa-lock" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a8a8a8", fontSize: "0.9rem" }}></i>
                  <input
                    id="floatingPassword"
                    name="password"
                    type={showPass ? "text" : "password"}
                    className="form-control text-white ps-5 pe-5"
                    placeholder="Mật khẩu"
                    value={form.password}
                    onChange={handleChange}
                    required
                    style={{ height: "48px", background: "#1a1a1a", border: "1px solid #333", color: "#fff" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#a8a8a8", cursor: "pointer", padding: "4px" }}
                  >
                    <i className={`fa-solid ${showPass ? "fa-eye-slash" : "fa-eye"}`}></i>
                  </button>
                </div>
              </div>

              {/* Remember / Forgot */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#a8a8a8", fontSize: "0.85rem", cursor: "pointer" }}>
                  <input type="checkbox" id="rememberMe" style={{ accentColor: "#FF6B00" }} />
                  Nhớ tài khoản
                </label>
                <Link to="/forgot-password" style={{ color: "#FF6B00", fontSize: "0.85rem", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, letterSpacing: "0.06em", textDecoration: "none" }}>
                  Quên mật khẩu?
                </Link>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "14px",
                  background: loading ? "#333" : "linear-gradient(135deg, #FF6B00, #e55d00)",
                  border: "none",
                  borderRadius: "10px",
                  color: "#fff",
                  fontFamily: "'Barlow Condensed', sans-serif",
                  fontWeight: 800,
                  fontSize: "1rem",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  cursor: loading ? "not-allowed" : "pointer",
                  transition: "all 0.3s",
                  boxShadow: loading ? "none" : "0 8px 24px rgba(255,107,0,0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
                onMouseEnter={(e) => { if (!loading) e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; }}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status"></span>
                    Đang xác thực...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-right-to-bracket"></i>
                    Đăng Nhập
                  </>
                )}
              </button>
            </form>

            <div style={{ marginTop: "28px", paddingTop: "24px", borderTop: "1px solid #1f1f1f", textAlign: "center" }}>
              <p style={{ color: "#a8a8a8", fontSize: "0.88rem", margin: 0 }}>
                Chưa có tài khoản?{" "}
                <Link to="/register" style={{ color: "#FF6B00", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, letterSpacing: "0.06em", textDecoration: "none" }}>
                  Đăng ký ngay
                </Link>
              </p>
            </div>

            <div style={{ marginTop: "16px", textAlign: "center" }}>
              <Link to="/" style={{ color: "#a8a8a8", fontSize: "0.82rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px", transition: "color 0.2s" }}
                onMouseEnter={(e) => e.currentTarget.style.color = "#FF6B00"}
                onMouseLeave={(e) => e.currentTarget.style.color = "#333"}
              >
                <i className="fa-solid fa-arrow-left"></i>
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}

export default LoginPage;
