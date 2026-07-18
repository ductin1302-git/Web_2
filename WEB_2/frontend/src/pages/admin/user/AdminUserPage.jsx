import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { getAllUsers, deleteUser, updateUserRole } from "../../../services/authService";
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

function AdminUserPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchUsers = async () => {
    try {
      const res = await getAllUsers();
      setUsers(res.data || []);
    } catch (error) {
      console.error(error);
      if (error.response?.status !== 404) showToast("Lỗi lấy danh sách người dùng", "error");
      else setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa người dùng này?")) return;
    try {
      await deleteUser(id);
      showToast("Đã xóa người dùng thành công", "success");
      fetchUsers();
    } catch {
      showToast("Xóa người dùng thất bại", "error");
    }
  };

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    return !q || (u.userName || "").toLowerCase().includes(q) ||
      (u.userDetails?.email || "").toLowerCase().includes(q);
  });

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Quản lý hệ thống</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Người dùng</h1>
            <p className="adm-page-subtitle">Quản lý tài khoản và phân quyền người dùng</p>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span className="adm-badge adm-badge--indigo">
              <i className="fa-solid fa-users"></i> {users.length} người dùng
            </span>
            <button className="adm-btn adm-btn--primary" onClick={() => navigate("/admin/users/create")}>
              <i className="fa-solid fa-plus"></i> Tạo người dùng
            </button>
          </div>
        </div>
      </div>

      <div className="adm-panel">
        <div className="adm-panel-head">
          <span className="adm-panel-title">
            <i className="fa-solid fa-users adm-text-indigo"></i> Danh sách tài khoản
          </span>
          <div className="adm-search" style={{ maxWidth: 280 }}>
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm tên, email..."
            />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          {loading ? (
            <div className="adm-empty">
              <i className="fa-solid fa-spinner fa-spin"></i>
              <p>Đang tải...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="adm-empty">
              <i className="fa-solid fa-users-slash"></i>
              <p>Chưa có người dùng nào.</p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tài khoản</th>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const rawRole = (u.role?.roleName || "USER").replace(/^ROLE_/, "");
                  const rc = roleConfig[rawRole] || roleConfig.USER;
                  return (
                    <tr key={u.id}>
                      <td>
                        <span style={{ color: "#818cf8", fontFamily: "monospace", fontWeight: 700 }}>#{u.id}</span>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: "50%",
                            background: "linear-gradient(135deg, #818cf8, #6366f1)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: "0.85rem", fontWeight: 900, color: "#fff", flexShrink: 0,
                          }}>
                            {(u.userName || "?")[0].toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 600, color: "#e2e8f0" }}>{u.userName}</span>
                        </div>
                      </td>
                      <td style={{ color: "#cbd5e1" }}>
                        {u.userDetails ? `${u.userDetails.firstName || ""} ${u.userDetails.lastName || ""}`.trim() || "—" : "—"}
                      </td>
                      <td style={{ color: "#818cf8" }}>{u.userDetails?.email || "—"}</td>
                      <td>
                        <span className={`adm-badge ${rc.cls}`} style={{ fontSize: "0.75rem" }}>{rc.label}</span>
                      </td>
                      <td style={{ textAlign: "right", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                        <button
                          className="adm-btn adm-btn--indigo adm-btn--sm"
                          onClick={() => navigate(`/admin/users/${u.id}/edit`, { state: { user: u } })}
                        >
                          <i className="fa-solid fa-pen"></i> Sửa
                        </button>
                        <button
                          className="adm-btn adm-btn--danger adm-btn--sm"
                          onClick={() => handleDelete(u.id)}
                          disabled={["SUPER_ADMIN", "ADMIN"].includes(rawRole)}
                        >
                          <i className="fa-solid fa-trash"></i> Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminUserPage;
