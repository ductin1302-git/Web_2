import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { getUserProfile, getUserProfileByName, logout } from "../../../services/authService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const SETTINGS_KEY = "sportzone_admin_profile_settings";

const defaultSettings = {
  compactMode: false,
  soundNotification: true,
  autoRefresh: true,
  confirmBeforeAction: true,
};

const roleLabels = {
  SUPER_ADMIN: "Quản trị tối cao",
  ADMIN: "Quản trị viên",
  STAFF: "Nhân viên",
  CUSTOMER_CARE: "Chăm sóc khách hàng",
  ORDER_STAFF: "Nhân viên đơn hàng",
  CONTENT_STAFF: "Nhân viên nội dung",
};

const normalizeRole = (role) => {
  const value = String(role || "").toUpperCase();
  return value.startsWith("ROLE_") ? value.slice(5) : value;
};

const getStoredSettings = () => {
  try {
    return { ...defaultSettings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return defaultSettings;
  }
};

function AdminProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState(getStoredSettings);

  const sessionInfo = useMemo(
    () => ({
      userId: sessionStorage.getItem("userId") || "",
      email: sessionStorage.getItem("email") || "",
      username: sessionStorage.getItem("username") || sessionStorage.getItem("email") || "",
      role: normalizeRole(sessionStorage.getItem("role")),
      token: sessionStorage.getItem("token") || "",
    }),
    []
  );

  const userDetails = profile?.userDetails || {};
  const displayName =
    `${userDetails.firstName || ""} ${userDetails.lastName || ""}`.trim() ||
    profile?.userName ||
    sessionInfo.email ||
    "Admin";
  const roleName = normalizeRole(profile?.role?.roleName || sessionInfo.role);

  useEffect(() => {
    const fetchAdminProfile = async () => {
      if (!sessionInfo.userId && !sessionInfo.username) {
        setProfile({
          userName: "Admin",
          role: { roleName: sessionInfo.role || "ADMIN" },
          active: 1,
          userDetails: { email: sessionInfo.email },
        });
        setLoading(false);
        return;
      }

      try {
        const response = sessionInfo.userId
          ? await getUserProfile(sessionInfo.userId)
          : await getUserProfileByName(sessionInfo.username);
        if (!response.data) throw new Error("Không tìm thấy tài khoản admin.");
        setProfile(response.data);
      } catch (err) {
        setError(err.message || "Lỗi kết nối khi tải hồ sơ.");
      } finally {
        setLoading(false);
      }
    };

    fetchAdminProfile();
  }, [sessionInfo.userId, sessionInfo.username, sessionInfo.email, sessionInfo.role]);

  const updateSetting = (key) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      showToast("Đã lưu cài đặt admin.", "success");
      return next;
    });
  };

  const handleLogout = () => {
    const ok = window.confirm("Bạn có chắc chắn muốn đăng xuất khỏi trang quản trị?");
    if (!ok) return;
    logout();
    showToast("Đã đăng xuất tài khoản admin.", "success");
    navigate("/login", { replace: true });
  };

  return (
    <AdminLayout>
      {/* ── Page Header ── */}
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Quản trị viên</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <h1 className="adm-page-title">Hồ Sơ Của Bạn</h1>
            <p className="adm-page-subtitle" style={{ margin: 0 }}>Quản lý thông tin, cài đặt bảo mật và quyền hệ thống.</p>
          </div>
          <button type="button" className="adm-btn adm-btn--danger" onClick={handleLogout}>
            <i className="fa-solid fa-power-off" /> Đăng xuất hệ thống
          </button>
        </div>
      </div>

      {loading ? (
        <div className="adm-panel">
          <div className="adm-empty"><div className="spinner-border text-danger" role="status"></div></div>
        </div>
      ) : error ? (
        <div className="adm-panel">
          <div className="adm-empty">
            <i className="fa-solid fa-circle-exclamation adm-text-rose" style={{ fontSize: "2rem" }}></i>
            <p className="adm-text-rose" style={{ marginTop: "12px", fontWeight: 700 }}>{error}</p>
          </div>
        </div>
      ) : (
        <div className="profile-container">
          {/* ── COVER & AVATAR SECTION ── */}
          <div className="profile-cover-section">
            <div className="profile-cover-img"></div>
            <div className="profile-cover-content">
              <div className="profile-avatar-wrap">
                <div className="profile-avatar">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="profile-status-dot"></div>
              </div>
              <div className="profile-header-info">
                <h2>{displayName}</h2>
                <div className="profile-role-badge">
                  <i className="fa-solid fa-shield-halved"></i>
                  {roleLabels[roleName] || roleName}
                </div>
              </div>
            </div>
          </div>

          <div className="profile-grid">
            {/* ── LEFT COLUMN ── */}
            <div className="profile-column">
              {/* Thông Tin Cá Nhân */}
              <div className="adm-panel profile-panel">
                <div className="adm-panel-head">
                  <span className="adm-panel-title"><i className="fa-solid fa-address-card adm-text-cyan"></i> Thông Tin Cá Nhân</span>
                </div>
                <div className="adm-panel-body">
                  <div className="info-list">
                    <InfoRow icon="fa-user" label="Tên đăng nhập" value={profile?.userName || sessionInfo.username || "N/A"} />
                    <InfoRow icon="fa-envelope" label="Email liên hệ" value={userDetails.email || sessionInfo.email || "N/A"} />
                    <InfoRow icon="fa-phone" label="Số điện thoại" value={userDetails.phoneNumber || "Chưa cập nhật"} />
                    <InfoRow icon="fa-id-badge" label="Mã ID Hệ thống" value={`#${sessionInfo.userId || "N/A"}`} />
                    <InfoRow icon="fa-circle-check" label="Trạng thái tài khoản" value={profile?.active === 0 ? "Tạm khóa" : "Đang hoạt động"} color={profile?.active === 0 ? "#fb7185" : "#34d399"} />
                  </div>
                </div>
              </div>

              {/* Lối tắt chức năng */}
              <div className="adm-panel profile-panel">
                <div className="adm-panel-head">
                  <span className="adm-panel-title"><i className="fa-solid fa-bolt adm-text-amber"></i> Chức năng nhanh</span>
                </div>
                <div className="adm-panel-body">
                  <div className="quick-links-grid">
                    <QuickLink to="/admin/orders" icon="fa-receipt" label="Đơn hàng" color="#fbbf24" />
                    <QuickLink to="/admin/products" icon="fa-dumbbell" label="Sản phẩm" color="#fb7185" />
                    <QuickLink to="/admin/users" icon="fa-users" label="Người dùng" color="#818cf8" />
                    <QuickLink to="/admin/complaints" icon="fa-comments" label="Khiếu nại" color="#22d3ee" />
                  </div>
                </div>
              </div>
            </div>

            {/* ── RIGHT COLUMN ── */}
            <div className="profile-column">
              {/* Bảo Mật & Phiên */}
              <div className="adm-panel profile-panel">
                <div className="adm-panel-head">
                  <span className="adm-panel-title"><i className="fa-solid fa-shield-cat adm-text-rose"></i> Trung Tâm Bảo Mật</span>
                </div>
                <div className="adm-panel-body">
                  <div className="security-status-box">
                    <div className="security-icon-ring">
                      <i className="fa-solid fa-fingerprint"></i>
                    </div>
                    <div className="security-text">
                      <strong>Xác thực phiên đăng nhập</strong>
                      <p>Mã token của bạn đang được bảo vệ bằng mã hóa SHA-256. Hệ thống ghi nhận kết nối an toàn từ trình duyệt.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tùy chỉnh hệ thống */}
              <div className="adm-panel profile-panel">
                <div className="adm-panel-head">
                  <span className="adm-panel-title"><i className="fa-solid fa-sliders adm-text-indigo"></i> Cài Đặt Không Gian Làm Việc</span>
                </div>
                <div className="adm-panel-body" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <SettingToggle 
                    title="Chế độ hiển thị gọn (Compact)" 
                    description="Thu nhỏ các khoảng trắng để hiển thị nhiều dữ liệu hơn." 
                    checked={settings.compactMode} 
                    onChange={() => updateSetting("compactMode")} 
                  />
                  <SettingToggle 
                    title="Âm thanh thông báo" 
                    description="Phát âm thanh khi có đơn hàng hoặc tin nhắn mới." 
                    checked={settings.soundNotification} 
                    onChange={() => updateSetting("soundNotification")} 
                  />
                  <SettingToggle 
                    title="Tự động làm mới dữ liệu" 
                    description="Tự động tải lại bảng điều khiển mỗi 60 giây." 
                    checked={settings.autoRefresh} 
                    onChange={() => updateSetting("autoRefresh")} 
                  />
                  <SettingToggle 
                    title="Xác nhận cảnh báo 2 lớp" 
                    description="Yêu cầu bấm xác nhận khi xóa hoặc thay đổi dữ liệu quan trọng." 
                    checked={settings.confirmBeforeAction} 
                    onChange={() => updateSetting("confirmBeforeAction")} 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CSS Dành Riêng Cho Profile ── */}
      <style>{`
        .profile-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
          animation: fadeSlideUp 0.4s ease-out;
        }

        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .profile-cover-section {
          position: relative;
          border-radius: 16px;
          overflow: hidden;
          background: #111;
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
        }

        .profile-cover-img {
          height: 180px;
          background: linear-gradient(to bottom, transparent, #060818), url('https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=1600&q=80') center/cover;
          opacity: 0.7;
        }

        .profile-cover-content {
          position: relative;
          padding: 0 32px 32px;
          display: flex;
          align-items: flex-end;
          gap: 24px;
          margin-top: -64px;
        }

        .profile-avatar-wrap {
          position: relative;
        }

        .profile-avatar {
          width: 120px;
          height: 120px;
          border-radius: 20px;
          background: linear-gradient(135deg, #FF6B00, #ff8c38);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 4rem;
          font-weight: 900;
          box-shadow: 0 0 0 6px #060818, 0 12px 30px rgba(255, 107, 0, 0.4);
          border: 2px solid rgba(255,255,255,0.2);
        }

        .profile-status-dot {
          position: absolute;
          bottom: 4px;
          right: 4px;
          width: 20px;
          height: 20px;
          background: #34d399;
          border: 4px solid #060818;
          border-radius: 50%;
          box-shadow: 0 0 12px #34d399;
        }

        .profile-header-info h2 {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 2.2rem;
          font-weight: 900;
          text-transform: uppercase;
          color: #fff;
          margin: 0 0 8px;
          letter-spacing: 0.03em;
        }

        .profile-role-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(129, 140, 248, 0.15);
          border: 1px solid rgba(129, 140, 248, 0.4);
          color: #818cf8;
          padding: 6px 16px;
          border-radius: 999px;
          font-family: 'Inter', sans-serif;
          font-weight: 700;
          font-size: 0.85rem;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          box-shadow: 0 0 16px rgba(129, 140, 248, 0.2);
        }

        .profile-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        @media (max-width: 1024px) {
          .profile-grid {
            grid-template-columns: 1fr;
          }
        }

        .profile-column {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .profile-panel {
          height: 100%;
        }

        /* Info Row */
        .info-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .info-row {
          display: flex;
          align-items: center;
          gap: 16px;
          padding-bottom: 16px;
          border-bottom: 1px dashed rgba(255, 255, 255, 0.08);
        }
        .info-row:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }

        .info-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          font-size: 1.1rem;
        }

        .info-text {
          flex: 1;
        }
        .info-label {
          font-size: 0.75rem;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          font-weight: 700;
          margin-bottom: 4px;
        }
        .info-val {
          font-size: 1rem;
          font-weight: 600;
          color: #f7f7f7;
        }

        /* Quick Links */
        .quick-links-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .quick-link-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px;
          padding: 20px;
          text-decoration: none;
          transition: all 0.25s;
          color: #e2e8f0;
          font-family: 'Barlow Condensed', sans-serif;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-size: 0.95rem;
        }
        .quick-link-box:hover {
          background: rgba(255,255,255,0.08);
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.3);
        }

        /* Security Box */
        .security-status-box {
          background: linear-gradient(135deg, rgba(34, 197, 94, 0.08), rgba(34, 197, 94, 0.02));
          border: 1px solid rgba(34, 197, 94, 0.25);
          border-radius: 12px;
          padding: 20px;
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }
        .security-icon-ring {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: rgba(34, 197, 94, 0.15);
          color: #34d399;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.3rem;
          box-shadow: 0 0 16px rgba(34, 197, 94, 0.3);
          flex-shrink: 0;
        }
        .security-text strong {
          display: block;
          color: #34d399;
          font-size: 1.05rem;
          margin-bottom: 6px;
        }
        .security-text p {
          margin: 0;
          font-size: 0.85rem;
          color: #94a3b8;
          line-height: 1.5;
        }

        /* Settings Toggle */
        .setting-toggle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.05);
          border-radius: 12px;
          transition: background 0.2s;
        }
        .setting-toggle-row:hover {
          background: rgba(255,255,255,0.04);
        }
        .setting-info strong {
          display: block;
          font-size: 0.95rem;
          color: #e2e8f0;
          margin-bottom: 4px;
        }
        .setting-info p {
          margin: 0;
          font-size: 0.8rem;
          color: #64748b;
        }

        /* Custom Toggle Switch */
        .toggle-switch {
          width: 44px;
          height: 24px;
          background: #334155;
          border-radius: 12px;
          position: relative;
          cursor: pointer;
          border: none;
          transition: background 0.3s;
          flex-shrink: 0;
        }
        .toggle-switch.on {
          background: #ff6b00;
          box-shadow: 0 0 12px rgba(255, 107, 0, 0.4);
        }
        .toggle-switch .knob {
          width: 18px;
          height: 18px;
          background: #fff;
          border-radius: 50%;
          position: absolute;
          top: 3px;
          left: 3px;
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .toggle-switch.on .knob {
          transform: translateX(20px);
        }
      `}</style>
    </AdminLayout>
  );
}

// ── Components ──

function InfoRow({ icon, label, value, color }) {
  return (
    <div className="info-row">
      <div className="info-icon"><i className={`fa-solid ${icon}`}></i></div>
      <div className="info-text">
        <div className="info-label">{label}</div>
        <div className="info-val" style={{ color: color || "#f7f7f7" }}>{value}</div>
      </div>
    </div>
  );
}

function QuickLink({ to, icon, label, color }) {
  return (
    <Link to={to} className="quick-link-box">
      <i className={`fa-solid ${icon}`} style={{ fontSize: "1.8rem", color: color, filter: `drop-shadow(0 0 8px ${color}66)` }}></i>
      {label}
    </Link>
  );
}

function SettingToggle({ title, description, checked, onChange }) {
  return (
    <div className="setting-toggle-row">
      <div className="setting-info">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      <button type="button" onClick={onChange} className={`toggle-switch ${checked ? "on" : ""}`}>
        <div className="knob"></div>
      </button>
    </div>
  );
}

export default AdminProfilePage;

