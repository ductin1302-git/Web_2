import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { createVoucherApi, fetchVouchers, updateVoucherApi } from "../../../services/commerceService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const EMPTY = { code: "", title: "", type: "PERCENT", value: "", minOrder: 0, maxDiscount: 0, startsAt: "", expiresAt: "", usageLimit: "", perUserLimit: 1, budget: "", audience: "ALL", active: true };
const TYPE_LABEL = { PERCENT: "Phần trăm", FIXED: "Số tiền", FREE_SHIPPING: "Miễn phí giao" };
const AUDIENCE_LABEL = { ALL: "Tất cả", NEW_CUSTOMER: "Khách mới", MEMBER: "Thành viên", BIRTHDAY: "Sinh nhật" };

function AdminVoucherFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (isEdit) {
        if (location.state?.voucher) {
          const v = location.state.voucher;
          setForm({ ...v, startsAt: v.startsAt?.slice(0, 16) || "", expiresAt: v.expiresAt?.slice(0, 16) || "" });
          setLoading(false);
        } else {
          try {
            const response = await fetchVouchers(true);
            const v = response.data?.find((item) => String(item.id) === String(id));
            if (v) {
              setForm({ ...v, startsAt: v.startsAt?.slice(0, 16) || "", expiresAt: v.expiresAt?.slice(0, 16) || "" });
            } else {
              showToast("Không tìm thấy voucher", "error");
              navigate("/admin/vouchers");
            }
          } catch (error) {
            showToast("Lỗi tải voucher", "error");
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
    const payload = {
      ...form,
      value: Number(form.value),
      minOrder: Number(form.minOrder || 0),
      maxDiscount: Number(form.maxDiscount || 0),
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perUserLimit: Number(form.perUserLimit || 1),
      budget: form.budget ? Number(form.budget) : null,
      startsAt: form.startsAt || null,
      expiresAt: form.expiresAt || null,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await updateVoucherApi(id, payload);
        showToast("Đã cập nhật voucher");
      } else {
        await createVoucherApi(payload);
        showToast("Đã tạo voucher mới");
      }
      navigate("/admin/vouchers");
    } catch (error) {
      showToast(error.response?.data?.message || "Không lưu được voucher", "error");
      console.error(error);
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
        <div className="adm-page-eyebrow">Khuyến mãi</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <h1 className="adm-page-title">{isEdit ? "Chỉnh sửa voucher" : "Tạo voucher mới"}</h1>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i> Quay lại
          </button>
        </div>
      </div>

      <div className="adm-panel p-4" style={{ maxWidth: 800, margin: "0 auto" }}>
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="adm-label">Mã voucher <span className="text-danger">*</span></label>
              <input required className="adm-input" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="adm-label">Tên chương trình <span className="text-danger">*</span></label>
              <input required className="adm-input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </div>

            <div className="col-md-4 mt-3">
              <label className="adm-label">Loại giảm <span className="text-danger">*</span></label>
              <select className="adm-input adm-select" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                {Object.entries(TYPE_LABEL).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-4 mt-3">
              <label className="adm-label">Giá trị giảm <span className="text-danger">*</span></label>
              <input type="number" min="0" className="adm-input" value={form.value} onChange={(event) => setForm({...form, value: event.target.value})} required />
            </div>
            <div className="col-md-4 mt-3">
              <label className="adm-label">Đơn tối thiểu</label>
              <input type="number" min="0" className="adm-input" value={form.minOrder} onChange={(event) => setForm({...form, minOrder: event.target.value})} />
            </div>

            <div className="col-md-4 mt-3">
              <label className="adm-label">Giảm tối đa</label>
              <input type="number" min="0" className="adm-input" value={form.maxDiscount} onChange={(event) => setForm({...form, maxDiscount: event.target.value})} />
            </div>
            <div className="col-md-4 mt-3">
              <label className="adm-label">Tổng số lượng</label>
              <input type="number" min="0" className="adm-input" value={form.usageLimit} onChange={(event) => setForm({...form, usageLimit: event.target.value})} />
            </div>
            <div className="col-md-4 mt-3">
              <label className="adm-label">Lượt/Người</label>
              <input type="number" min="0" className="adm-input" value={form.perUserLimit} onChange={(event) => setForm({...form, perUserLimit: event.target.value})} />
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Ngân sách chương trình</label>
              <input type="number" min="0" className="adm-input" value={form.budget} onChange={(event) => setForm({...form, budget: event.target.value})} />
            </div>

            <div className="col-md-6 mt-3">
              <label className="adm-label">Thời gian bắt đầu</label>
              <input type="datetime-local" className="adm-input" value={form.startsAt} onChange={(event) => setForm({...form, startsAt: event.target.value})} />
            </div>
            <div className="col-md-6 mt-3">
              <label className="adm-label">Thời gian kết thúc</label>
              <input type="datetime-local" className="adm-input" value={form.expiresAt} onChange={(event) => setForm({...form, expiresAt: event.target.value})} />
            </div>

            <div className="col-12 mt-3">
              <label className="adm-label">Đối tượng khách hàng</label>
              <select className="adm-input adm-select" value={form.audience} onChange={(event) => setForm({...form, audience: event.target.value})}>
                {Object.entries(AUDIENCE_LABEL).map(([key,label]) => <option value={key} key={key}>{label}</option>)}
              </select>
            </div>

            <div className="col-12 mt-4" style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => navigate(-1)}>Hủy</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                {saving ? <div className="spinner-border spinner-border-sm"></div> : (isEdit ? "Cập Nhật" : "Tạo Voucher")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default AdminVoucherFormPage;
