import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { getAllUsers, getUserProfile, getUserProfileByName, updateUserRole, updateUserProfile, register } from "../../../services/authService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const roleConfig = {
  USER: { label: "Người dùng", cls: "adm-badge--muted" },
  ADMIN: { label: "Quản trị viên", cls: "adm-badge--orange" },
  STAFF: { label: "Nhân viên", cls: "adm-badge--amber" },
  CUSTOMER_CARE: { label: "Chăm sóc khách hàng", cls: "adm-badge--cyan" },
  SUPER_ADMIN: { label: "Quản trị viên", cls: "adm-badge--rose" },
  ORDER_STAFF: { label: "Nhân viên", cls: "adm-badge--amber" },
  CONTENT_STAFF: { label: "Nhân viên", cls: "adm-badge--indigo" },
};

const roleOptions = ["USER", "ADMIN", "STAFF", "CUSTOMER_CARE"];

function AdminUserFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    userName: "",
    password: "", // only for create
    firstName: "",
    lastName: "",
    email: "",
    role: "USER"
  });

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (isEdit) {
        if (location.state?.user) {
          const u = location.state.user;
          const rawRole = (u.role?.roleName || "USER").replace(/^ROLE_/, "");
          setForm({
            userName: u.userName || "",
            firstName: u.userDetails?.firstName || "",
            lastName: u.userDetails?.lastName || "",
            email: u.userDetails?.email || "",
            role: rawRole
          });
          setLoading(false);
        } else {
          try {
            const res = await getUserProfile(id);
            const u = res.data;
            if (u) {
              const rawRole = (u.role?.roleName || "USER").replace(/^ROLE_/, "");
              setForm({
                userName: u.userName || "",
                firstName: u.userDetails?.firstName || "",
                lastName: u.userDetails?.lastName || "",
                email: u.userDetails?.email || "",
                role: rawRole
              });
            } else {
              showToast("Không tìm thấy người dùng", "error");
              navigate("/admin/users");
            }
          } catch (error) {
            showToast("Lỗi tải dữ liệu người dùng", "error");
            navigate("/admin/users");
          } finally {
            setLoading(false);
          }
        }
      }
    };
    init();
  }, [id, isEdit, location.state, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        await updateUserProfile(id, {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email
        });
        
        // Cập nhật role nếu thay đổi
        await updateUserRole(id, form.role);

        showToast("Cập nhật thông tin thành công", "success");
      } else {
        // Create user
        await register({
          username: form.userName,
          password: form.password,
          email: form.email,
          fullName: `${form.firstName} ${form.lastName}`.trim()
        });
        if (form.role !== "USER") {
          const created = await getUserProfileByName(form.userName);
          if (created.data?.id) await updateUserRole(created.data.id, form.role);
        }
        showToast("Tạo người dùng mới thành công", "success");
      }
      navigate("/admin/users");
    } catch (error) {
      showToast(error.response?.data?.message || "Không lưu được thông tin", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <AdminLayout><div className="text-center mt-5"><div className="spinner-border text-primary" /></div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="adm-page-header mb-4">
        <div className="adm-page-eyebrow">Quản lý hệ thống</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">{isEdit ? "Chi tiết người dùng" : "Tạo người dùng mới"}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="adm-panel p-4" style={{ maxWidth: 800, margin: "0 auto" }}>
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="adm-label">Tài khoản (Username) <span className="text-danger">*</span></label>
              <input 
                required 
                className="adm-input" 
                value={form.userName} 
                onChange={(e) => setForm({ ...form, userName: e.target.value })}
                disabled={isEdit}
              />
              {isEdit && <small className="adm-text-muted">Không thể thay đổi username.</small>}
            </div>

            {!isEdit && (
              <div className="col-md-6">
                <label className="adm-label">Mật khẩu <span className="text-danger">*</span></label>
                <input 
                  required 
                  type="password"
                  className="adm-input" 
                  value={form.password} 
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}

            <div className="col-md-6 mt-3">
              <label className="adm-label">Họ (First Name)</label>
              <input 
                className="adm-input" 
                value={form.firstName} 
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </div>

            <div className="col-md-6 mt-3">
              <label className="adm-label">Tên (Last Name)</label>
              <input 
                className="adm-input" 
                value={form.lastName} 
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </div>

            <div className="col-md-6 mt-3">
              <label className="adm-label">Email <span className="text-danger">*</span></label>
              <input 
                required 
                type="email"
                className="adm-input" 
                value={form.email} 
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="col-md-6 mt-3">
              <label className="adm-label">Vai trò</label>
              <select 
                className="adm-input adm-select" 
                value={form.role} 
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {roleOptions.map((key) => (
                  <option key={key} value={key}>{roleConfig[key].label}</option>
                ))}
              </select>
            </div>

            <div className="col-12 mt-4" style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>Hủy</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                {saving ? <div className="spinner-border spinner-border-sm"></div> : (isEdit ? "Cập Nhật" : "Tạo Người Dùng")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default AdminUserFormPage;
