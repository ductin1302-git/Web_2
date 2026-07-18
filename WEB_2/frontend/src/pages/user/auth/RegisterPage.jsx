import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { register } from "../../../services/authService";

const inputStyle = {
  background: "#1a1a1a",
  border: "1px solid #333",
  color: "#fff",
};

const labelStyle = {
  display: "block",
  fontFamily: "'Barlow Condensed', sans-serif",
  fontWeight: 700,
  fontSize: "0.75rem",
  letterSpacing: "0.15em",
  textTransform: "uppercase",
  color: "#a8a8a8",
  marginBottom: "6px",
};

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    phoneNumber: "",
    birthDate: "",
    gender: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^0\d{9}$/.test(form.phoneNumber.trim())) {
      setError("Số điện thoại phải gồm 10 số và bắt đầu bằng 0.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Mật khẩu nhập lại không trùng khớp.");
      return;
    }

    setLoading(true);

    try {
      await register(form);
      // toast.success("Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay.");
      navigate("/login");
    } catch (err) {
      console.error(err);
      setError("Đăng ký thất bại. Tên đăng nhập hoặc email có thể đã tồn tại.");
    } finally {
      setLoading(false);
    }
  };

  return (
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
      <div style={{ width: "100%", maxWidth: "640px", margin: "0 auto", position: "relative", zIndex: 1 }}>
        <div style={{ background: "#111", border: "1px solid #1f1f1f", borderRadius: "20px", overflow: "hidden", boxShadow: "0 32px 80px rgba(0,0,0,0.7)" }}>
          <div style={{ height: "3px", background: "linear-gradient(90deg, #FF6B00, #FF9A4D)" }}></div>
          <div style={{ padding: "40px 40px 32px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px" }}>
              <div style={{ width: "36px", height: "36px", background: "#FF6B00", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="fa-solid fa-bolt" style={{ color: "#fff" }}></i>
              </div>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.5rem", fontWeight: 900, color: "#fff", textTransform: "uppercase" }}>
                Sport<span style={{ color: "#FF6B00" }}>Zone</span>
              </span>
            </div>
            <h2 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.9rem", fontWeight: 900, color: "#fff", textTransform: "uppercase", margin: "0 0 4px" }}>
              Đăng Ký Thành Viên
            </h2>
            <p style={{ color: "#a8a8a8", margin: "0 0 24px", fontSize: "0.88rem" }}>
              Tạo tài khoản để nhận ưu đãi độc quyền và theo dõi đơn thể thao.
            </p>

            {error && (
              <div style={{ background: "rgba(255,59,48,0.1)", border: "1px solid rgba(255,59,48,0.3)", borderRadius: "10px", padding: "12px 16px", marginBottom: "20px", color: "#ff6b6b", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.88rem" }}>
                <i className="fa-solid fa-circle-xmark"></i>{error}
              </div>
            )}

            <form onSubmit={handleRegister}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Họ và tên</label>
                  <input name="fullName" type="text" className="form-control" style={inputStyle} placeholder="Nguyễn Văn A" value={form.fullName} onChange={handleChange} required />
                </div>
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Tên đăng nhập</label>
                  <input name="username" type="text" className="form-control" style={inputStyle} placeholder="username123" value={form.username} onChange={handleChange} required />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Email</label>
                  <input name="email" type="email" className="form-control" style={inputStyle} placeholder="name@example.com" value={form.email} onChange={handleChange} required />
                </div>
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Số điện thoại</label>
                  <input name="phoneNumber" type="tel" inputMode="numeric" className="form-control" style={inputStyle} placeholder="09xxxxxxxx" value={form.phoneNumber} onChange={handleChange} required />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Ngày sinh</label>
                  <input name="birthDate" type="date" className="form-control" style={inputStyle} value={form.birthDate} onChange={handleChange} required />
                </div>
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Giới tính</label>
                  <select name="gender" className="form-select" style={inputStyle} value={form.gender} onChange={handleChange} required>
                    <option value="">Chọn giới tính</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Mật khẩu</label>
                  <input name="password" type="password" className="form-control" style={inputStyle} placeholder="••••••••" value={form.password} onChange={handleChange} required />
                </div>
                <div className="col-md-6 mb-3">
                  <label style={labelStyle}>Nhập lại mật khẩu</label>
                  <input name="confirmPassword" type="password" className="form-control" style={inputStyle} placeholder="••••••••" value={form.confirmPassword} onChange={handleChange} required />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{ width: "100%", padding: "14px", background: loading ? "#333" : "linear-gradient(135deg, #FF6B00, #e55d00)", border: "none", borderRadius: "10px", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: "1rem", letterSpacing: "0.1em", textTransform: "uppercase", cursor: loading ? "not-allowed" : "pointer", marginTop: "8px", boxShadow: loading ? "none" : "0 8px 24px rgba(255,107,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
              >
                {loading ? (<><span className="spinner-border spinner-border-sm" role="status"></span>Đang tạo tài khoản...</>) : (<><i className="fa-solid fa-user-plus"></i>Đăng Ký Thành Viên</>)}
              </button>
            </form>

            <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid #1f1f1f", textAlign: "center" }}>
              <p style={{ color: "#a8a8a8", fontSize: "0.88rem", margin: 0 }}>
                Đã có tài khoản?{" "}
                <Link to="/login" style={{ color: "#FF6B00", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, textDecoration: "none" }}>Đăng nhập</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
