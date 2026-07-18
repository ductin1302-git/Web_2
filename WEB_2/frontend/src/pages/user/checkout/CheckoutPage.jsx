import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUserAddress, deleteUserAddress, getUserAddresses, getUserProfile, updateUserAddress } from "../../../services/authService";
import { getCart } from "../../../services/cartService";
import { fetchSavedVouchers, fetchShippingConfig, fetchVouchers } from "../../../services/commerceService";
import { createOrder } from "../../../services/orderService";
import { createMoMoPayment } from "../../../services/momoService";
import { getCartMeta, getSavedVoucherCodes, getShippingConfig, showToast } from "../../../services/shopConfigService";
import UserLayout from "../../../layouts/UserLayout";
import FullScreenLoader from "../../../components/common/FullScreenLoader";
import "./CheckoutPage.css";

const districts = ["Quận 1", "Quận 3", "Quận 4", "Quận 5", "Quận 7", "Quận 10", "Bình Thạnh", "Phú Nhuận", "Tân Bình", "Thủ Đức"];
const MOCK_STORES = {
  "Quận 1": ["SportZone Nguyễn Huệ - Quận 1", "SportZone Lê Lợi - Quận 1", "SportZone Pasteur - Quận 1"],
  "Quận 3": ["SportZone CMT8 - Quận 3", "SportZone Võ Văn Tần - Quận 3"],
  "Quận 4": ["SportZone Hoàng Diệu - Quận 4", "SportZone Khánh Hội - Quận 4"],
  "Quận 5": ["SportZone Nguyễn Trãi - Quận 5", "SportZone Trần Hưng Đạo - Quận 5"],
  "Quận 7": ["SportZone Nguyễn Thị Thập - Quận 7", "SportZone Crescent Mall - Quận 7"],
  "Quận 10": ["SportZone Sư Vạn Hạnh - Quận 10", "SportZone Vạn Hạnh Mall - Quận 10"],
  "Bình Thạnh": ["SportZone Landmark 81 - Bình Thạnh", "SportZone Phan Đăng Lưu - Bình Thạnh"],
  "Phú Nhuận": ["SportZone Phan Xích Long - Phú Nhuận", "SportZone Nguyễn Văn Trỗi - Phú Nhuận"],
  "Tân Bình": ["SportZone Cộng Hòa - Tân Bình", "SportZone Hoàng Văn Thụ - Tân Bình"],
  "Thủ Đức": ["SportZone Võ Văn Ngân - Thủ Đức", "SportZone Gigamall - Thủ Đức"],
};
const payments = [
  ["COD", "Thanh toán khi nhận hàng (COD)", "fa-money-bill-wave"],
  ["MOMO", "Ví MoMo / Thẻ ATM / Visa", "fa-wallet"]
];
const emptyAddress = { label: "Nhà riêng", name: "", phone: "", address: "", district: "Quận 1", isDefault: true };

const addressStorageKey = (userId) => `sportzone_addresses_${userId || "guest"}`;
const readAddresses = (userId) => JSON.parse(localStorage.getItem(addressStorageKey(userId)) || "[]");
const writeAddresses = (userId, addresses) => localStorage.setItem(addressStorageKey(userId), JSON.stringify(addresses));
const makeId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function CheckoutPage() {
  const navigate = useNavigate();
  const userId = sessionStorage.getItem("userId");
  const [shippingConfig, setShippingConfig] = useState(() => getShippingConfig());
  const [cart, setCart] = useState([]);
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [savedVoucherCodes, setSavedVoucherCodes] = useState(() => getSavedVoucherCodes());
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState("");
  const [addressDraft, setAddressDraft] = useState(emptyAddress);
  const [successLoader, setSuccessLoader] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    phone: "",
    note: "",
    paymentMethod: "COD",
    district: "Quận 1",
    store: "",
    shippingMethod: "",
  });

  const applyAddress = (address) => {
    if (!address) return;
    setSelectedAddressId(address.id);
    setForm((current) => ({
      ...current,
      name: address.name,
      phone: address.phone,
      address: address.address,
      district: address.district,
      store: (MOCK_STORES[address.district] || [`SportZone Trung Tâm - ${address.district}`])[0],
    }));
    setErrors((current) => ({ ...current, name: "", phone: "", address: "", district: "" }));
  };

  const persistAddresses = (next, selectedId) => {
    setAddresses(next);
    writeAddresses(userId, next);
    const selected = next.find((item) => item.id === selectedId) || next.find((item) => item.isDefault) || next[0];
    if (selected) applyAddress(selected);
  };

  useEffect(() => {
    const refreshShipping = async () => {
      let config;
      try {
        const response = await fetchShippingConfig();
        config = { stores: response.data.stores.map((store) => store.name), methods: response.data.methods };
      } catch {
        config = getShippingConfig();
      }
      setShippingConfig(config);
      setForm((current) => ({
        ...current,
        store: config.stores?.includes(current.store) ? current.store : config.stores?.[0] || "",
        shippingMethod: config.methods.some((method) => method.id === current.shippingMethod) ? current.shippingMethod : config.methods[0]?.id || "",
      }));
    };

    refreshShipping();
    getCart().then((response) => setCart(response.data || [])).catch(() => setCart([]));
    fetchVouchers().then((response) => setVouchers(response.data || [])).catch(() => setVouchers([]));
    if (userId) {
      fetchSavedVouchers(userId)
        .then((response) => setSavedVoucherCodes((response.data || []).map((item) => item.voucher?.code).filter(Boolean)))
        .catch(() => setSavedVoucherCodes(getSavedVoucherCodes()));
    } else {
      setSavedVoucherCodes(getSavedVoucherCodes());
    }

    const loadAddresses = async () => {
      try {
        const response = userId ? await getUserAddresses(userId) : { data: readAddresses(userId) };
        const loaded = response.data || [];
        if (loaded.length) {
          setAddresses(loaded);
          writeAddresses(userId, loaded);
          applyAddress(loaded.find((item) => item.isDefault) || loaded[0]);
          setAddressFormOpen(false);
        } else {
          setAddressFormOpen(true);
        }
      } catch (error) {
        const saved = readAddresses(userId);
        if (saved.length) {
          setAddresses(saved);
          applyAddress(saved.find((item) => item.isDefault) || saved[0]);
          setAddressFormOpen(false);
        } else {
          setAddressFormOpen(true);
        }
      }
    };
    loadAddresses();

    if (userId) {
      getUserProfile(userId).then((response) => {
        const details = response.data?.userDetails;
        if (!details) return;
        const profileName = `${details.firstName || ""} ${details.lastName || ""}`.trim();
        const profileAddress = details.street ? `${details.streetNumber ? `${details.streetNumber} ` : ""}${details.street}` : "";
        setAddressDraft((current) => ({
          ...current,
          name: current.name || profileName,
          phone: current.phone || details.phoneNumber || "",
          address: current.address || profileAddress,
          district: details.locality && districts.includes(details.locality) ? details.locality : current.district,
        }));
        setForm((current) => ({
          ...current,
          name: current.name || profileName,
          phone: current.phone || details.phoneNumber || "",
        }));
      }).catch((error) => console.error("Lỗi lấy thông tin user:", error));
    }

    window.addEventListener("shipping-config-updated", refreshShipping);
    return () => window.removeEventListener("shipping-config-updated", refreshShipping);
  }, [userId]);

  const cartMeta = getCartMeta();
  const availableStores = useMemo(() => MOCK_STORES[form.district] || [`SportZone Trung Tâm - ${form.district}`], [form.district]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + Number(cartMeta[item.product?.id]?.price || item.product?.price || 0) * Number(item.quantity || 0), 0), [cart, cartMeta]);
  const selectedShipping = shippingConfig.methods.find((method) => method.id === form.shippingMethod);
  const shippingFee = Number(selectedShipping?.fee || 0);
  const discount = appliedVoucher ? Math.min(appliedVoucher.type === "PERCENT" ? subtotal * Number(appliedVoucher.value) / 100 : Number(appliedVoucher.value), Number(appliedVoucher.maxDiscount || Infinity)) : 0;
  const total = Math.max(0, subtotal + shippingFee - discount);
  const isVoucherUsable = (voucher) => {
    const now = Date.now();
    const startsAt = voucher.startsAt ? new Date(voucher.startsAt).getTime() : null;
    const expiresAt = voucher.expiresAt ? new Date(voucher.expiresAt).getTime() : null;
    return voucher.active && (!startsAt || startsAt <= now) && (!expiresAt || expiresAt >= now);
  };
  const savedVouchers = vouchers.filter((voucher) => savedVoucherCodes.includes(voucher.code) && isVoucherUsable(voucher));

  const validateAddress = (address) => {
    const next = {};
    if (!address.name.trim()) next.name = "Vui lòng nhập họ tên người nhận.";
    if (!address.phone.trim()) next.phone = "Vui lòng nhập số điện thoại.";
    else if (!/^0\d{9}$/.test(address.phone.trim())) next.phone = "Số điện thoại phải gồm 10 số và bắt đầu bằng 0.";
    if (!address.address.trim()) next.address = "Vui lòng nhập số nhà và tên đường.";
    else if (address.address.trim().length < 5) next.address = "Địa chỉ quá ngắn, vui lòng nhập cụ thể hơn.";
    if (!address.district) next.district = "Vui lòng chọn quận/huyện.";
    return next;
  };

  const saveAddress = async () => {
    const nextErrors = validateAddress(addressDraft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return showToast("Vui lòng kiểm tra lại thông tin địa chỉ.", "error");
    const saved = {
      ...addressDraft,
      id: editingAddressId || makeId(),
      label: addressDraft.label.trim() || "Địa chỉ",
      name: addressDraft.name.trim(),
      phone: addressDraft.phone.trim(),
      address: addressDraft.address.trim(),
    };
    const apiPayload = {
      label: saved.label,
      name: saved.name,
      phone: saved.phone,
      address: saved.address,
      district: saved.district,
      isDefault: saved.isDefault,
    };
    try {
      let response;
      if (userId && editingAddressId) response = await updateUserAddress(userId, editingAddressId, apiPayload);
      else if (userId) response = await createUserAddress(userId, apiPayload);
      const persisted = response?.data || saved;
      const refreshed = userId ? (await getUserAddresses(userId)).data || [] : [];
      const next = refreshed.length
        ? refreshed
        : (editingAddressId ? addresses.map((item) => item.id === editingAddressId ? persisted : item) : [persisted, ...addresses]);
      persistAddresses(next, persisted.id);
      showToast("Đã lưu địa chỉ giao hàng");
    } catch (error) {
      const base = editingAddressId ? addresses.map((item) => item.id === editingAddressId ? saved : item) : [saved, ...addresses];
      const next = base.map((item, index) => ({ ...item, isDefault: saved.isDefault ? item.id === saved.id : (base.length === 1 ? index === 0 : item.isDefault) }));
      persistAddresses(next, saved.id);
      showToast("Đã lưu địa chỉ tạm trên trình duyệt");
    } finally {
      setAddressDraft(emptyAddress);
      setEditingAddressId("");
      setAddressFormOpen(false);
    }
  };

  const editAddress = (address) => {
    setAddressDraft(address);
    setEditingAddressId(address.id);
    setAddressFormOpen(true);
  };

  const deleteAddress = async (addressId) => {
    if (!window.confirm("Xóa địa chỉ này khỏi sổ địa chỉ?")) return;
    try {
      if (userId) await deleteUserAddress(userId, addressId);
      const refreshed = userId ? (await getUserAddresses(userId)).data || [] : [];
      const next = refreshed.length ? refreshed : addresses.filter((item) => item.id !== addressId);
      const normalized = next.map((item, index) => ({ ...item, isDefault: next.some((a) => a.isDefault) ? item.isDefault : index === 0 }));
      persistAddresses(normalized, selectedAddressId === addressId ? normalized[0]?.id : selectedAddressId);
      if (!normalized.length) {
        setSelectedAddressId("");
        setAddressFormOpen(true);
      }
    } catch (error) {
      const next = addresses.filter((item) => item.id !== addressId);
      const normalized = next.map((item, index) => ({ ...item, isDefault: next.some((a) => a.isDefault) ? item.isDefault : index === 0 }));
      persistAddresses(normalized, selectedAddressId === addressId ? normalized[0]?.id : selectedAddressId);
    }
  };

  const setDefaultAddress = async (addressId) => {
    const selected = addresses.find((item) => item.id === addressId);
    if (!selected) return;
    try {
      if (userId) {
        await updateUserAddress(userId, addressId, {
          label: selected.label,
          name: selected.name,
          phone: selected.phone,
          address: selected.address,
          district: selected.district,
          isDefault: true,
        });
        const refreshed = (await getUserAddresses(userId)).data || [];
        persistAddresses(refreshed, addressId);
      } else {
        persistAddresses(addresses.map((item) => ({ ...item, isDefault: item.id === addressId })), addressId);
      }
      showToast("Đã đặt làm địa chỉ mặc định");
    } catch (error) {
      persistAddresses(addresses.map((item) => ({ ...item, isDefault: item.id === addressId })), addressId);
    }
  };

  const startNewAddress = () => {
    setAddressDraft({ ...emptyAddress, isDefault: !addresses.length });
    setEditingAddressId("");
    setAddressFormOpen(true);
    setErrors({});
  };

  const handleDraftChange = ({ target: { name, value, type, checked } }) => {
    setAddressDraft((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleChange = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const applyVoucher = (code = voucherCode) => {
    const voucher = vouchers.find((item) => item.code === code.trim().toUpperCase() && item.active);
    if (!voucher) return showToast("Mã voucher không tồn tại hoặc đã tắt", "error");
    if (voucher.startsAt && new Date(voucher.startsAt) > new Date()) return showToast(`Voucher bắt đầu từ ${new Date(voucher.startsAt).toLocaleDateString("vi-VN")}, hiện chưa sử dụng được`, "error");
    if (voucher.expiresAt && new Date(voucher.expiresAt) < new Date()) return showToast("Voucher đã hết hạn", "error");
    if (subtotal < Number(voucher.minOrder || 0)) return showToast(`Đơn tối thiểu ${Number(voucher.minOrder).toLocaleString("vi-VN")}đ`, "error");
    setAppliedVoucher(voucher);
    setVoucherCode(voucher.code);
    showToast("Áp dụng voucher thành công");
  };

  const validateCheckout = () => {
    const next = validateAddress(form);
    if (!selectedAddressId) next.address = next.address || "Vui lòng chọn hoặc lưu một địa chỉ giao hàng.";
    if (!form.store) next.store = "Vui lòng chọn cửa hàng chuẩn bị đơn.";
    if (!form.shippingMethod) next.shippingMethod = "Vui lòng chọn hình thức giao hàng.";
    if (!form.paymentMethod) next.paymentMethod = "Vui lòng chọn phương thức thanh toán.";
    setErrors(next);
    if (!Object.keys(next).length) return true;
    showToast(`Vui lòng bổ sung: ${Object.values(next).join(" ")}`, "error");
    return false;
  };

  const checkout = async (event) => {
    event.preventDefault();
    if (!validateCheckout()) return;
    if (!cart.length) return showToast("Giỏ hàng đang trống, vui lòng thêm sản phẩm trước.", "error");
    setLoading(true);
    try {
      const response = await createOrder(Number(userId), cart, { ...form, subtotal, shippingFee, discount, total, voucherCode: appliedVoucher?.code || "", cartMeta });
      const order = response.data || response;
      
      if (form.paymentMethod === "MOMO") {
        try {
          const momoRes = await createMoMoPayment(order.id, total, "Thanh toán đơn hàng " + (order.orderCode || order.id));
          if (momoRes.data && momoRes.data.payUrl) {
            window.location.href = momoRes.data.payUrl;
            return;
          }
        } catch (e) {
          console.error("Lỗi gọi MoMo:", e);
          const errorMsg = e.response?.data?.message || e.message;
          showToast("Không thể khởi tạo thanh toán MoMo: " + errorMsg, "error");
          setLoading(false);
          return; // Dừng lại không chuyển hướng
        }
      }
      
      showToast("Đặt hàng thành công");
      setSuccessLoader(true);
      setTimeout(() => {
        navigate("/orders");
      }, 2500);
    } catch (error) {
      console.error("Lỗi checkout:", error.response?.data || error);
      const fieldErrors = error.response?.data?.fields;
      if (fieldErrors) setErrors((current) => ({ ...current, ...fieldErrors }));
      showToast(error.response?.data?.message || error.response?.data?.detail || "Không thể tạo đơn hàng. Vui lòng thử lại.", "error");
      setLoading(false);
    }
  };

  const renderError = (field) => errors[field] ? <div className="invalid-feedback d-block">{errors[field]}</div> : null;

  return (
    <UserLayout>
      {successLoader && <FullScreenLoader message="Thanh toán thành công! Đang chuyển hướng..." />}
      <div className="checkout-page container py-4">
        <div className="checkout-heading">
          <div><span className="eyebrow">GIAO HÀNG SPORTZONE</span><h2>Hoàn tất đơn hàng</h2><p>Chọn địa chỉ đã lưu hoặc thêm địa chỉ mới trước khi đặt hàng</p></div>
          <div className="secure-label"><i className="fa-solid fa-shield-halved"></i> Thanh toán an toàn</div>
        </div>

        <form onSubmit={checkout} noValidate>
          <div className="row g-4">
            <div className="col-lg-7">
              <section className="checkout-card">
                <div className="checkout-section-title">
                  <h4><span>1</span>Sổ địa chỉ giao hàng</h4>
                  <button type="button" className="btn-add-address" onClick={startNewAddress}><i className="fa-solid fa-plus"></i> Thêm địa chỉ</button>
                </div>

                {addresses.length > 0 && (
                  <div className="address-book">
                    {addresses.map((item) => (
                      <article className={`address-card ${selectedAddressId === item.id ? "selected" : ""}`} key={item.id} onClick={() => applyAddress(item)}>
                        <div className="address-card-main">
                          <div className="address-card-head">
                            <b>{item.label}</b>
                            {item.isDefault && <span>Mặc định</span>}
                          </div>
                          <strong>{item.name} · {item.phone}</strong>
                          <p>{item.address}, {item.district}, TP. Hồ Chí Minh</p>
                        </div>
                        <div className="address-actions" onClick={(event) => event.stopPropagation()}>
                          {!item.isDefault && <button type="button" onClick={() => setDefaultAddress(item.id)}>Mặc định</button>}
                          <button type="button" onClick={() => editAddress(item)}>Sửa</button>
                          <button type="button" className="danger" onClick={() => deleteAddress(item.id)}>Xóa</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {addressFormOpen && (
                  <div className="address-editor">
                    <div className="row g-3">
                      <div className="col-md-5"><label>Nhãn địa chỉ</label><input name="label" className="form-control" value={addressDraft.label} onChange={handleDraftChange} placeholder="Nhà riêng, Công ty..." /></div>
                      <div className="col-md-7"><label>Người nhận <b className="text-danger">*</b></label><input name="name" className={`form-control ${errors.name ? "is-invalid" : ""}`} value={addressDraft.name} onChange={handleDraftChange} placeholder="Nguyễn Văn A" />{renderError("name")}</div>
                      <div className="col-md-6"><label>Số điện thoại <b className="text-danger">*</b></label><input name="phone" className={`form-control ${errors.phone ? "is-invalid" : ""}`} value={addressDraft.phone} onChange={handleDraftChange} placeholder="09xxxxxxxx" inputMode="numeric" />{renderError("phone")}</div>
                      <div className="col-md-6"><label>Quận/Huyện <b className="text-danger">*</b></label><select name="district" className={`form-select ${errors.district ? "is-invalid" : ""}`} value={addressDraft.district} onChange={handleDraftChange}>{districts.map((item) => <option key={item}>{item}</option>)}</select>{renderError("district")}</div>
                      <div className="col-12"><label>Số nhà, tên đường <b className="text-danger">*</b></label><input name="address" className={`form-control ${errors.address ? "is-invalid" : ""}`} value={addressDraft.address} onChange={handleDraftChange} placeholder="Ví dụ: 123 Nguyễn Thị Minh Khai" />{renderError("address")}</div>
                      <div className="col-12"><label className="address-default-check"><input type="checkbox" name="isDefault" checked={addressDraft.isDefault} onChange={handleDraftChange} /> Đặt làm địa chỉ mặc định</label></div>
                    </div>
                    <div className="address-editor-actions">
                      <button type="button" className="btn btn-light" onClick={() => { setAddressFormOpen(false); setEditingAddressId(""); setErrors({}); }}>Hủy</button>
                      <button type="button" className="btn btn-danger" onClick={saveAddress}>{editingAddressId ? "Cập nhật địa chỉ" : "Lưu địa chỉ"}</button>
                    </div>
                  </div>
                )}

                <div className="row g-3 mt-2">
                  <div className="col-md-6"><label>Cửa hàng chuẩn bị đơn <b className="text-danger">*</b></label><select name="store" className={`form-select ${errors.store ? "is-invalid" : ""}`} value={form.store} onChange={handleChange}><option value="">-- Chọn cửa hàng --</option>{availableStores.map((item) => <option key={item}>{item}</option>)}</select>{renderError("store")}</div>
                  <div className="col-md-6"><label>Ghi chú cho cửa hàng</label><input name="note" className="form-control" value={form.note} onChange={handleChange} placeholder="Gọi trước khi giao..." /></div>
                </div>
              </section>

              <section className={`checkout-card ${errors.shippingMethod ? "checkout-section-error" : ""}`}>
                <h4><span>2</span>Chọn hình thức giao <b className="text-danger">*</b></h4>
                <div className="shipping-grid">
                  {shippingConfig.methods.map((method) => (
                    <label className={`shipping-option ${form.shippingMethod === method.id ? "selected" : ""}`} key={method.id}>
                      <input type="radio" name="shippingMethod" value={method.id} checked={form.shippingMethod === method.id} onChange={handleChange} />
                      <div><b>{method.name}</b><small><i className="fa-regular fa-clock"></i> {method.eta}</small></div>
                      <strong>{Number(method.fee).toLocaleString("vi-VN")}đ</strong>
                    </label>
                  ))}
                </div>
                {renderError("shippingMethod")}
              </section>

              <section className={`checkout-card ${errors.paymentMethod ? "checkout-section-error" : ""}`}>
                <h4><span>3</span>Phương thức thanh toán <b className="text-danger">*</b></h4>
                <div className="payment-options">
                  {payments.map(([id, label, icon]) => (
                    <label className={form.paymentMethod === id ? "selected" : ""} key={id}>
                      <input type="radio" name="paymentMethod" value={id} checked={form.paymentMethod === id} onChange={handleChange} />
                      <i className={`fa-solid ${icon}`}></i><span>{label}</span>
                    </label>
                  ))}
                </div>
                {renderError("paymentMethod")}
              </section>
            </div>

            <div className="col-lg-5">
              <aside className="checkout-summary">
                <h4>Đơn hàng của bạn</h4>
                <div className="order-items">
                  {cart.map((item) => (
                    <div className="order-item" key={`${item.product?.id}-${item.variantId || "default"}`}>
                      <div className="d-flex gap-3"><img src={item.product?.imageUrls?.[0] || item.product?.imageUrl || "https://placehold.co/100x100"} alt="Sản phẩm" className="rounded-2" style={{width: 48, height: 48, objectFit: "cover"}} /><div><b>{item.product?.productName}</b><small>Kích cỡ {cartMeta[item.product?.id]?.size || "Tiêu chuẩn"} · x{item.quantity}</small></div></div>
                      <span>{(Number(cartMeta[item.product?.id]?.price || item.product?.price || 0) * item.quantity).toLocaleString("vi-VN")}đ</span>
                    </div>
                  ))}
                </div>
                <div className="voucher-box">
                  <label><i className="fa-solid fa-ticket"></i> Voucher</label>
                  <div className="input-group"><input className="form-control text-uppercase" placeholder="Nhập mã giảm giá" value={voucherCode} onChange={(event) => setVoucherCode(event.target.value)} /><button type="button" className="btn btn-outline-danger" onClick={() => applyVoucher()}>Áp dụng</button></div>
                  {savedVouchers.length > 0 && <div className="saved-vouchers"><small>Mã đã lưu:</small>{savedVouchers.map((voucher) => <button type="button" key={voucher.code} onClick={() => applyVoucher(voucher.code)}>{voucher.code}</button>)}</div>}
                  {appliedVoucher && <div className="voucher-applied"><i className="fa-solid fa-circle-check"></i> {appliedVoucher.title}</div>}
                </div>
                <div className="price-lines">
                  <div><span>Tạm tính</span><b>{subtotal.toLocaleString("vi-VN")}đ</b></div>
                  <div><span>Phí giao hàng</span><b>{shippingFee.toLocaleString("vi-VN")}đ</b></div>
                  {discount > 0 && <div className="discount"><span>Mã giảm giá</span><b>-{discount.toLocaleString("vi-VN")}đ</b></div>}
                  <div className="total"><span>Tổng thanh toán</span><b>{total.toLocaleString("vi-VN")}đ</b></div>
                </div>
                <button className="btn-place-order" disabled={loading}>{loading ? "Đang xử lý..." : `Đặt hàng · ${total.toLocaleString("vi-VN")}đ`}</button>
                <p className="terms"><i className="fa-solid fa-lock"></i> Thông tin của bạn được bảo mật</p>
              </aside>
            </div>
          </div>
        </form>
      </div>
    </UserLayout>
  );
}

export default CheckoutPage;
