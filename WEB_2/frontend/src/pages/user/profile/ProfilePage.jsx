import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { changeUserPassword, getUserProfile, updateUserProfile } from "../../../services/authService";
import { fetchSavedVouchers } from "../../../services/commerceService";
import { getRecommendationsByUser } from "../../../services/recommendationService";
import { applyThemeMode, getThemeMode, saveThemeMode, showToast } from "../../../services/shopConfigService";
import UserLayout from "../../../layouts/UserLayout";
import "./ProfilePage.css";

const toProfileForm = (profile) => ({
  firstName: profile?.userDetails?.firstName || profile?.firstName || "",
  lastName: profile?.userDetails?.lastName || profile?.lastName || "",
  email: profile?.userDetails?.email || profile?.email || "",
  phoneNumber: profile?.userDetails?.phoneNumber || profile?.phoneNumber || profile?.phone || "",
  birthDate: profile?.userDetails?.birthDate || profile?.birthDate || "",
  gender: profile?.userDetails?.gender || profile?.gender || "",
  street: profile?.userDetails?.street || "",
  locality: profile?.userDetails?.locality || "",
  country: profile?.userDetails?.country || "",
});

const emptyPasswordForm = { currentPassword: "", newPassword: "", confirmPassword: "" };

function ProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTabParam = searchParams.get("tab");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState([]);
  const [savedVouchers, setSavedVouchers] = useState([]);
  const [themeMode, setThemeMode] = useState(() => getThemeMode());
  const [activePanel, setActivePanel] = useState(() => searchParams.get("tab") === "settings" ? "settings" : "profile");
  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
  const [passwordVisible, setPasswordVisible] = useState({ currentPassword: false, newPassword: false, confirmPassword: false });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState("");
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    birthDate: "",
    gender: "",
    street: "",
    locality: "",
    country: "",
  });

  useEffect(() => {
    const loadProfile = async () => {
      const userId = sessionStorage.getItem("userId");
      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        const response = await getUserProfile(userId);
        setProfile(response.data);
        setProfileForm(toProfileForm(response.data));
        const reviewResponse = await getRecommendationsByUser(userId).catch(() => ({ data: [] }));
        setReviews(reviewResponse.data || []);
        const voucherResponse = await fetchSavedVouchers(userId).catch(() => ({ data: [] }));
        setSavedVouchers((voucherResponse.data || []).map((item) => ({
          ...item.voucher,
          savedAt: item.savedAt,
          walletUsed: item.used,
        })).filter((item) => item.code));
      } catch (err) {
        console.error("Lỗi lấy thông tin tài khoản:", err);
        setError("Không thể tải thông tin tài khoản!");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
    applyThemeMode(getThemeMode());
  }, []);

  useEffect(() => {
    setActivePanel(activeTabParam === "settings" ? "settings" : "profile");
  }, [activeTabParam]);

  const switchPanel = (panel) => {
    setActivePanel(panel);
    setSearchParams(panel === "settings" ? { tab: "settings" } : {});
  };

  const displayName = profile?.userDetails ? `${profile.userDetails.firstName || ""} ${profile.userDetails.lastName || ""}`.trim() : profile?.userName;
  const genderText = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" };

  const formatVoucherValue = (voucher) => {
    if (voucher.type === "PERCENT") return `${voucher.value}%`;
    if (voucher.type === "FREE_SHIPPING") return "Freeship";
    return `${Number(voucher.value || 0).toLocaleString("vi-VN")}đ`;
  };
  const formatVoucherDate = (value) => value ? new Date(value).toLocaleDateString("vi-VN") : "Không giới hạn";

  const updatePasswordField = (event) => {
    const { name, value } = event.target;
    setSettingsNotice("");
    setPasswordForm((current) => ({ ...current, [name]: value }));
  };

  const togglePasswordVisible = (field) => {
    setPasswordVisible((current) => ({ ...current, [field]: !current[field] }));
  };

  const submitPasswordChange = async (event) => {
    event.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      showToast("Mật khẩu mới phải có ít nhất 6 ký tự", "error");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast("Mật khẩu nhập lại không khớp", "error");
      return;
    }

    const userId = sessionStorage.getItem("userId");
    setPasswordSaving(true);
    try {
      await changeUserPassword(userId, passwordForm.currentPassword, passwordForm.newPassword);
      setPasswordForm(emptyPasswordForm);
      setPasswordVisible({ currentPassword: false, newPassword: false, confirmPassword: false });
      setSettingsNotice("Đổi mật khẩu thành công. Form đã được làm mới.");
      showToast("Đổi mật khẩu thành công");
    } catch (err) {
      showToast(err.response?.data?.message || "Không thể đổi mật khẩu", "error");
    } finally {
      setPasswordSaving(false);
    }
  };

  const toggleTheme = () => {
    const nextMode = themeMode === "light" ? "dark" : "light";
    setThemeMode(saveThemeMode(nextMode));
    showToast(nextMode === "light" ? "Đã bật chế độ sáng" : "Đã bật chế độ tối");
  };

  const updateProfileField = (event) => {
    const { name, value } = event.target;
    setSettingsNotice("");
    setProfileForm((current) => ({ ...current, [name]: value }));
  };

  const submitProfileUpdate = async (event) => {
    event.preventDefault();
    const userId = sessionStorage.getItem("userId");
    setProfileSaving(true);
    try {
      // Wrap fields in userDetails as backend expects, but also send at root just in case
      const payload = { ...profileForm, userDetails: { ...profileForm } };
      const response = await updateUserProfile(userId, payload);
      // Response may return the updated profile or just userDetails
      const updated = response.data;
      if (updated) {
        setProfile((prev) => ({
          ...prev,
          ...updated,
          userDetails: updated.userDetails || { ...profileForm },
        }));
        setProfileForm(toProfileForm(updated));
      }
      setSettingsNotice("Cập nhật hồ sơ thành công. Thông tin đã được làm mới.");
      showToast("Cập nhật hồ sơ thành công");
    } catch (err) {
      showToast(err.response?.data?.message || "Không thể cập nhật hồ sơ", "error");
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <UserLayout>
      <div className="container mt-4 pb-5 profile-page-container">
        {loading ? (
          <div className="text-center my-5"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Đang tải...</span></div></div>
        ) : error ? (
          <div className="alert alert-danger rounded-3">{error}</div>
        ) : !profile ? (
          <div className="alert alert-warning rounded-3">Không tìm thấy thông tin tài khoản!</div>
        ) : (
          <div className="row g-4">
            {/* SIDEBAR */}
            <div className="col-lg-4">
              <div className="profile-card sidebar-card sticky-top" style={{ top: "110px", padding: "0", overflow: "hidden" }}>
                <div className="profile-banner-compact" style={{ height: "120px", position: "relative" }}>
                  <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=1000&auto=format&fit=crop" alt="Banner" style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.6)" }} />
                  <div style={{ position: "absolute", bottom: "-35px", left: "24px" }}>
                    <div className="profile-avatar-compact" style={{ width: "76px", height: "76px", background: "#FF6B00", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", color: "#fff", border: "4px solid #111", boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}>
                      <i className="fa-solid fa-user"></i>
                    </div>
                  </div>
                </div>
                
                <div style={{ padding: "45px 24px 24px 24px" }}>
                  <h4 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.5rem", fontWeight: "900", color: "#fff", margin: "0 0 6px 0", textTransform: "uppercase" }}>
                    {displayName || profile.userName}
                  </h4>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
                    <span className="profile-role-badge">{profile.role ? profile.role.roleName : "ROLE_USER"}</span>
                    {profile.active === 1 && <span style={{ color: "#00C853", fontSize: "0.8rem", fontWeight: "600" }}><i className="fa-solid fa-circle-check me-1"></i>Đã xác thực</span>}
                  </div>

                  <div className="profile-mini-tabs" aria-label="Chuyển mục hồ sơ">
                    <button type="button" className={activePanel === "profile" ? "active" : ""} onClick={() => switchPanel("profile")}><i className="fa-solid fa-user"></i> Hồ sơ</button>
                    <button type="button" className={activePanel === "settings" ? "active" : ""} onClick={() => switchPanel("settings")}><i className="fa-solid fa-gear"></i> Cài đặt</button>
                  </div>
                  <div className="profile-menu-hint">
                    <i className="fa-solid fa-chevron-up"></i>
                    <span>Đơn hàng, yêu thích, ví voucher và thông báo đã được chuyển lên menu tài khoản ở thanh trên.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="col-lg-8">
              {/* Account Info */}
              {activePanel === "profile" && <div className="profile-card main-card mb-4" style={{ padding: "32px" }}>
                <div className="profile-header text-start mb-4">
                  <h3 className="profile-title">HỒ SƠ CÁ NHÂN</h3>
                  <div className="profile-subtitle">Quản lý thông tin tài khoản để bảo mật và nhận nhiều ưu đãi từ SportZone</div>
                </div>

                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="profile-info-item">
                      <div className="profile-info-icon"><i className="fa-regular fa-user"></i></div>
                      <div className="profile-info-text">
                        <div className="profile-info-label">Tên đăng nhập</div>
                        <div className="profile-info-value">{profile.userName}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="profile-info-item">
                      <div className="profile-info-icon"><i className="fa-regular fa-envelope"></i></div>
                      <div className="profile-info-text">
                        <div className="profile-info-label">Email khách hàng</div>
                        <div className="profile-info-value">{profile.userDetails ? profile.userDetails.email : "N/A"}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="profile-info-item">
                      <div className="profile-info-icon"><i className="fa-solid fa-phone"></i></div>
                      <div className="profile-info-text">
                        <div className="profile-info-label">Số điện thoại</div>
                        <div className="profile-info-value">{profile.userDetails?.phoneNumber || "Chưa cập nhật"}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="profile-info-item">
                      <div className="profile-info-icon"><i className="fa-regular fa-calendar"></i></div>
                      <div className="profile-info-text">
                        <div className="profile-info-label">Ngày sinh</div>
                        <div className="profile-info-value">{profile.userDetails?.birthDate ? new Date(profile.userDetails.birthDate).toLocaleDateString("vi-VN") : "Chưa cập nhật"}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="profile-info-item">
                      <div className="profile-info-icon"><i className="fa-solid fa-venus-mars"></i></div>
                      <div className="profile-info-text">
                        <div className="profile-info-label">Giới tính</div>
                        <div className="profile-info-value">{genderText[profile.userDetails?.gender] || "Chưa cập nhật"}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="profile-info-item">
                      <div className="profile-info-icon"><i className="fa-solid fa-shield-halved"></i></div>
                      <div className="profile-info-text">
                        <div className="profile-info-label">Trạng thái tài khoản</div>
                        <div className="profile-info-value">{profile.active === 1 ? <span className="status-badge">Hoạt động</span> : <span className="status-badge bg-secondary">Tạm khóa</span>}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>}

              {/* Account Settings */}
              {activePanel === "settings" && <div className="profile-card account-settings-card mb-4" style={{ padding: "32px" }}>
                <div className="profile-header text-start mb-4">
                  <span className="profile-section-kicker">CÀI ĐẶT</span>
                  <h3 className="profile-title">CÀI ĐẶT TÀI KHOẢN</h3>
                  <div className="profile-subtitle">Quản lý bảo mật, giao diện và cập nhật thông tin hồ sơ của bạn.</div>
                </div>

                {settingsNotice && (
                  <div className="settings-success-notice" role="status">
                    <i className="fa-solid fa-circle-check"></i>
                    <span>{settingsNotice}</span>
                  </div>
                )}

                <div className="settings-order-label">1. Đổi mật khẩu và chế độ sáng/tối</div>
                <div className="settings-grid">
                  <div className="settings-panel">
                    <div className="settings-panel-head">
                      <span className="settings-icon"><i className="fa-solid fa-lock"></i></span>
                      <div>
                        <h4>Đổi mật khẩu</h4>
                        <p>Nên dùng mật khẩu riêng, khó đoán và tối thiểu 6 ký tự.</p>
                      </div>
                    </div>

                    <form onSubmit={submitPasswordChange} className="settings-form">
                      <label>Mật khẩu hiện tại</label>
                      <div className="password-input-wrap">
                        <input
                          type={passwordVisible.currentPassword ? "text" : "password"}
                          name="currentPassword"
                          className="form-control"
                          value={passwordForm.currentPassword}
                          onChange={updatePasswordField}
                          autoComplete="current-password"
                          required
                        />
                        <button
                          type="button"
                          className="password-eye-btn"
                          onClick={() => togglePasswordVisible("currentPassword")}
                          aria-label={passwordVisible.currentPassword ? "Ẩn mật khẩu hiện tại" : "Hiện mật khẩu hiện tại"}
                        >
                          <i className={`fa-regular ${passwordVisible.currentPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                        </button>
                      </div>

                      <label>Mật khẩu mới</label>
                      <div className="password-input-wrap">
                        <input
                          type={passwordVisible.newPassword ? "text" : "password"}
                          name="newPassword"
                          className="form-control"
                          value={passwordForm.newPassword}
                          onChange={updatePasswordField}
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="password-eye-btn"
                          onClick={() => togglePasswordVisible("newPassword")}
                          aria-label={passwordVisible.newPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
                        >
                          <i className={`fa-regular ${passwordVisible.newPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                        </button>
                      </div>

                      <label>Nhập lại mật khẩu mới</label>
                      <div className="password-input-wrap">
                        <input
                          type={passwordVisible.confirmPassword ? "text" : "password"}
                          name="confirmPassword"
                          className="form-control"
                          value={passwordForm.confirmPassword}
                          onChange={updatePasswordField}
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="password-eye-btn"
                          onClick={() => togglePasswordVisible("confirmPassword")}
                          aria-label={passwordVisible.confirmPassword ? "Ẩn mật khẩu nhập lại" : "Hiện mật khẩu nhập lại"}
                        >
                          <i className={`fa-regular ${passwordVisible.confirmPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                        </button>
                      </div>

                      <button type="submit" className="btn-profile-solid" disabled={passwordSaving}>
                        {passwordSaving ? (
                          <>
                            <span className="spinner-border spinner-border-sm"></span>
                            Đang cập nhật
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-shield-halved"></i>
                            Lưu mật khẩu
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  <div className="settings-panel">
                    <div className="settings-panel-head">
                      <span className="settings-icon"><i className="fa-solid fa-circle-half-stroke"></i></span>
                      <div>
                        <h4>Chế độ sáng/tối</h4>
                        <p>Chuyển giao diện toàn bộ trang web và lưu lại cho lần truy cập sau.</p>
                      </div>
                    </div>

                    <button type="button" className={`theme-toggle ${themeMode === "light" ? "is-light" : ""}`} onClick={toggleTheme}>
                      <span className="theme-toggle-track">
                        <span className="theme-toggle-thumb">
                          <i className={`fa-solid ${themeMode === "light" ? "fa-sun" : "fa-moon"}`}></i>
                        </span>
                      </span>
                      <span>
                        <b>{themeMode === "light" ? "Đang dùng chế độ sáng" : "Đang dùng chế độ tối"}</b>
                        <small>{themeMode === "light" ? "Nền sáng, chữ tối, phù hợp ban ngày." : "Nền tối, giảm chói khi dùng ban đêm."}</small>
                      </span>
                    </button>
                  </div>
                </div>

                <div className="settings-order-label mt-4">2. Cập nhật thông tin hồ sơ</div>
                <form className="profile-update-form" onSubmit={submitProfileUpdate}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label>Họ</label>
                      <input className="form-control" name="firstName" value={profileForm.firstName} onChange={updateProfileField} required />
                    </div>
                    <div className="col-md-6">
                      <label>Tên</label>
                      <input className="form-control" name="lastName" value={profileForm.lastName} onChange={updateProfileField} required />
                    </div>
                    <div className="col-md-6">
                      <label>Email</label>
                      <input className="form-control" type="email" name="email" value={profileForm.email} onChange={updateProfileField} required />
                    </div>
                    <div className="col-md-6">
                      <label>Số điện thoại</label>
                      <input className="form-control" name="phoneNumber" value={profileForm.phoneNumber} onChange={updateProfileField} placeholder="09xxxxxxxx" />
                    </div>
                    <div className="col-md-6">
                      <label>Ngày sinh</label>
                      <input className="form-control" type="date" name="birthDate" value={profileForm.birthDate} onChange={updateProfileField} />
                    </div>
                    <div className="col-md-6">
                      <label>Giới tính</label>
                      <select className="form-select" name="gender" value={profileForm.gender} onChange={updateProfileField}>
                        <option value="">Chọn giới tính</option>
                        <option value="MALE">Nam</option>
                        <option value="FEMALE">Nữ</option>
                        <option value="OTHER">Khác</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label>Địa chỉ</label>
                      <input className="form-control" name="street" value={profileForm.street} onChange={updateProfileField} placeholder="Số nhà, tên đường" />
                    </div>
                    <div className="col-md-6">
                      <label>Khu vực</label>
                      <input className="form-control" name="locality" value={profileForm.locality} onChange={updateProfileField} placeholder="Quận/Huyện, Tỉnh/Thành" />
                    </div>
                    <div className="col-md-6">
                      <label>Quốc gia</label>
                      <input className="form-control" name="country" value={profileForm.country} onChange={updateProfileField} placeholder="Việt Nam" />
                    </div>
                  </div>

                  <button type="submit" className="btn-profile-solid mt-3" disabled={profileSaving}>
                    {profileSaving ? (
                      <>
                        <span className="spinner-border spinner-border-sm"></span>
                        Đang lưu hồ sơ
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-floppy-disk"></i>
                        Cập nhật hồ sơ
                      </>
                    )}
                  </button>
                </form>
              </div>}

              {/* Saved Vouchers */}
              {activePanel === "profile" && <div className="profile-card saved-voucher-card mb-4" style={{ padding: "32px" }}>
                <div className="saved-voucher-head d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <h3 className="reviews-section-title mb-0" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.4rem", fontWeight: "800", color: "#fff", textTransform: "uppercase" }}>
                      <i className="fa-solid fa-ticket text-primary me-2"></i> Kho Voucher Của Bạn
                    </h3>
                  </div>
                  <Link to="/vouchers" style={{ color: "#FF6B00", fontWeight: "700", textDecoration: "none", fontSize: "0.9rem" }}>Xem tất cả <i className="fa-solid fa-arrow-right ms-1"></i></Link>
                </div>

                {savedVouchers.length === 0 ? (
                  <div className="saved-voucher-empty p-4 text-center rounded-3" style={{ background: "#1a1a1a", border: "1px dashed #333" }}>
                    <i className="fa-solid fa-ticket mb-2" style={{ fontSize: "2rem", color: "#a8a8a8" }}></i>
                    <p style={{ color: "#999", marginBottom: "12px" }}>Bạn chưa lưu voucher nào.</p>
                    <Link to="/vouchers" className="btn btn-sm btn-outline-warning" style={{ borderColor: "#FF6B00", color: "#FF6B00" }}>Tìm voucher ngay</Link>
                  </div>
                ) : (
                  <div className="saved-voucher-list d-flex flex-column gap-3">
                    {savedVouchers.slice(0, 3).map((voucher) => (
                      <div className="saved-voucher-row d-flex align-items-center p-3 rounded-3" style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", gap: "16px" }} key={voucher.id || voucher.code}>
                        <div className="saved-voucher-icon rounded-3 d-flex align-items-center justify-content-center" style={{ width: "60px", height: "60px", background: "rgba(255,107,0,0.1)", color: "#FF6B00", fontSize: "1.5rem" }}>
                          <i className="fa-solid fa-tag"></i>
                        </div>
                        <div className="saved-voucher-main flex-grow-1">
                          <div className="saved-voucher-code" style={{ fontSize: "0.8rem", fontWeight: "800", color: "#FF6B00", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "4px" }}>MÃ: {voucher.code}</div>
                          <strong style={{ color: "#fff", display: "block", marginBottom: "4px" }}>{voucher.title}</strong>
                          <span style={{ color: "#999", fontSize: "0.85rem" }}>Đơn tối thiểu {Number(voucher.minOrder || 0).toLocaleString("vi-VN")}đ · HSD {formatVoucherDate(voucher.expiresAt)}</span>
                        </div>
                        <div className="saved-voucher-value fw-bold fs-5" style={{ color: "#FF6B00", fontFamily: "'Barlow Condensed', sans-serif" }}>
                          {formatVoucherValue(voucher)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>}

              {/* Reviews */}
              {activePanel === "profile" && <div className="profile-card" style={{ padding: "32px" }}>
                <h3 className="reviews-section-title mb-4" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.4rem", fontWeight: "800", color: "#fff", textTransform: "uppercase" }}>
                  <i className="fa-solid fa-star text-warning me-2"></i> Lịch sử đánh giá
                </h3>
                
                {reviews.length === 0 ? (
                  <div className="empty-reviews-banner rounded-3 p-5 text-center" style={{ background: "#1a1a1a", border: "1px dashed #333" }}>
                    <i className="fa-regular fa-comment-dots mb-3" style={{ fontSize: "2.5rem", color: "#a8a8a8" }}></i>
                    <p style={{ color: "#999", marginBottom: "4px" }}>Bạn chưa viết đánh giá nào.</p>
                    <small style={{ color: "#a8a8a8", display: "block", marginBottom: "16px" }}>Khám phá sản phẩm và chia sẻ trải nghiệm của bạn!</small>
                    <Link to="/products" className="btn btn-sm btn-outline-warning" style={{ borderColor: "#FF6B00", color: "#FF6B00" }}>Mua sắm ngay</Link>
                  </div>
                ) : (
                  <div className="row g-3">
                    {reviews.map((review, index) => (
                      <div className="col-12" key={review.id || index}>
                        <div className="card border-0 rounded-3 p-3" style={{ backgroundColor: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <div className="fw-bold text-white">{review.product?.productName || "Sản phẩm"}</div>
                            <div className="text-warning small">{[...Array(5)].map((_, i) => <i key={i} className={i < review.rating ? "fa-solid fa-star" : "fa-regular fa-star"}></i>)}</div>
                          </div>
                          <p style={{ color: "#ccc", margin: 0, fontSize: "0.95rem" }}>{review.comment}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>}
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}

export default ProfilePage;
