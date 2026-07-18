import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { forgotPassword, resetPassword } from "../../../services/authService";

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setLoading(true);

    try {
      const res = await forgotPassword(email);
      setSuccessMessage(res.data || "Mã OTP đã được gửi đến email của bạn.");
      setStep(2);
    } catch (err) {
      const errorData = err.response?.data;
      if (typeof errorData === 'string') {
        setError(errorData);
      } else if (errorData && errorData.message) {
        setError(errorData.message);
      } else if (errorData && errorData.error) {
        setError(`Lỗi: ${errorData.error}`);
      } else {
        setError("Đã có lỗi xảy ra. Vui lòng kiểm tra lại thông tin.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setLoading(true);

    try {
      const res = await resetPassword(email, otp, newPassword);
      setSuccessMessage(res.data || "Mật khẩu đã được cập nhật thành công.");
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      const errorData = err.response?.data;
      if (typeof errorData === 'string') {
        setError(errorData);
      } else if (errorData && errorData.message) {
        setError(errorData.message);
      } else if (errorData && errorData.error) {
        setError(`Lỗi: ${errorData.error}`);
      } else {
        setError("Xác nhận OTP thất bại. Vui lòng kiểm tra lại.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center"
      style={{
        background: "#0a0a0a",
      }}
    >
      <div className="container" style={{ maxWidth: "1000px" }}>
        <div className="card border-0 rounded-4 overflow-hidden" style={{ background: "#111", border: "1px solid #2a2a2a" }}>
          <div className="row g-0">
            {/* Left Image Section */}
            <div className="col-md-6 d-none d-md-block position-relative">
              <div
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=1000&auto=format&fit=crop')",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  height: "100%",
                  minHeight: "500px",
                }}
              ></div>
              <div
                className="position-absolute top-0 start-0 w-100 h-100"
                style={{
                  background: "linear-gradient(to bottom, rgba(255,107,0,0.5), rgba(0,0,0,0.8))",
                }}
              ></div>
              <div className="position-absolute bottom-0 start-0 p-5 text-white">
                <h3 className="fw-bold mb-3" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "2.5rem", textTransform: "uppercase" }}>Tìm Lại Mật Khẩu</h3>
                <p className="mb-0 text-light" style={{ fontSize: "1.1rem", opacity: 0.9 }}>
                  Đừng lo lắng, chúng tôi sẽ giúp bạn lấy lại quyền truy cập để tiếp tục mua sắm trang bị thể thao tại SportZone.
                </p>
              </div>
            </div>

            {/* Right Form Section */}
            <div className="col-md-6 d-flex align-items-center">
              <div className="p-5 w-100">
                <div className="text-center mb-5">
                  <div className="d-inline-flex align-items-center gap-2 mb-4">
                    <span className="d-inline-flex align-items-center justify-content-center rounded-3 text-white" style={{ width: 44, height: 44, background: "#FF6B00" }}>
                      <i className="fa-solid fa-bolt"></i>
                    </span>
                    <strong className="fs-3 text-uppercase text-white">Sport<span style={{ color: "#FF6B00" }}>Zone</span></strong>
                  </div>
                  <h3 className="fw-extrabold mb-2" style={{ letterSpacing: "-0.5px", fontFamily: "'Barlow Condensed', sans-serif", color: "#FF6B00", textTransform: "uppercase", fontSize: "2rem" }}>
                    QUÊN MẬT KHẨU
                  </h3>
                  <p style={{ color: "#a8a8a8" }} className="mb-0">
                    {step === 1
                      ? "Nhập email của bạn để nhận mã khôi phục"
                      : "Nhập mã OTP và mật khẩu mới"}
                  </p>
                </div>

                {error && (
                  <div className="alert alert-danger rounded-3 border-0 bg-danger text-white shadow-sm" role="alert">
                    <i className="fas fa-exclamation-circle me-2"></i>{error}
                  </div>
                )}
                {successMessage && (
                  <div className="alert alert-success rounded-3 border-0 bg-success text-white shadow-sm" role="alert">
                    <i className="fas fa-check-circle me-2"></i>{successMessage}
                  </div>
                )}

                {step === 1 ? (
                  <form onSubmit={handleRequestOtp}>
                    <div style={{ marginBottom: "24px" }}>
                      <label style={{ display: "block", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#a8a8a8", marginBottom: "8px" }}>
                        Email đăng ký
                      </label>
                      <div style={{ position: "relative" }}>
                        <i className="fa-solid fa-envelope" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a8a8a8", fontSize: "0.9rem" }}></i>
                        <input
                          name="email"
                          type="email"
                          className="form-control text-white ps-5"
                          id="floatingEmail"
                          placeholder="Nhập email của bạn"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          style={{ height: "48px", background: "#1a1a1a", border: "1px solid #333", color: "#fff", borderRadius: "10px" }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn-sport-primary w-100 py-3 rounded-pill fw-bold"
                      disabled={loading}
                    >
                      {loading ? (
                        <span><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Đang gửi...</span>
                      ) : (
                        "GỬI MÃ KHÔI PHỤC"
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword}>
                    <div style={{ marginBottom: "20px" }}>
                      <label style={{ display: "block", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#a8a8a8", marginBottom: "8px" }}>
                        Mã OTP (6 số)
                      </label>
                      <div style={{ position: "relative" }}>
                        <i className="fa-solid fa-key" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a8a8a8", fontSize: "0.9rem" }}></i>
                        <input
                          type="text"
                          className="form-control text-white ps-5"
                          id="floatingOtp"
                          placeholder="Nhập mã 6 số"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          required
                          style={{ letterSpacing: "3px", height: "48px", fontSize: "1.2rem", fontWeight: "bold", background: "#1a1a1a", border: "1px solid #333", color: "#fff", borderRadius: "10px" }}
                        />
                      </div>
                    </div>

                    <div style={{ marginBottom: "24px" }}>
                      <label style={{ display: "block", fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#a8a8a8", marginBottom: "8px" }}>
                        Mật khẩu mới
                      </label>
                      <div style={{ position: "relative" }}>
                        <i className="fa-solid fa-lock" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a8a8a8", fontSize: "0.9rem" }}></i>
                        <input
                          type="password"
                          className="form-control text-white ps-5"
                          id="floatingPassword"
                          placeholder="Nhập mật khẩu mới"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          style={{ height: "48px", background: "#1a1a1a", border: "1px solid #333", color: "#fff", borderRadius: "10px" }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn-sport-primary w-100 py-3 rounded-pill fw-bold"
                      disabled={loading}
                    >
                      {loading ? (
                        <span><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Đang xử lý...</span>
                      ) : (
                        "XÁC NHẬN ĐỔI MẬT KHẨU"
                      )}
                    </button>
                  </form>
                )}

                <div className="text-center mt-4">
                  <p className="mb-0" style={{ color: "#a8a8a8" }}>
                    <i className="fas fa-arrow-left me-1"></i> Quay lại trang{" "}
                    <Link to="/login" className="fw-bold text-decoration-none" style={{ color: "#FF6B00", transition: "color 0.2s ease" }}>
                      Đăng nhập
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
