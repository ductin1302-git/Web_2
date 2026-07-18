const SIZE_KEY = "sportzone_product_sizes";
const cartMetaKey = () => `sportzone_cart_meta_${sessionStorage.getItem("userId") || "guest"}`;
const SHIPPING_KEY = "sportzone_shipping_config";
const VOUCHER_KEY = "sportzone_vouchers";
const BANNER_KEY = "sportzone_campaign_banners";
const THEME_KEY = "sportzone_theme";
const savedVoucherKey = () => `sportzone_saved_vouchers_${sessionStorage.getItem("userId") || "guest"}`;

const read = (key, fallback) => JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export const getProductSizes = (productId) => read(SIZE_KEY, {})[productId] || [];
export const saveProductSizes = (productId, sizes) => {
  const all = read(SIZE_KEY, {});
  all[productId] = sizes;
  write(SIZE_KEY, all);
};

export const getCartMeta = () => read(cartMetaKey(), {});
export const setCartItemMeta = (productId, meta) => {
  const key = cartMetaKey();
  const all = read(key, {});
  all[productId] = meta;
  write(key, all);
};
export const removeCartItemMeta = (productId) => {
  const key = cartMetaKey();
  const all = read(key, {});
  delete all[productId];
  write(key, all);
};
export const clearCartMeta = () => localStorage.removeItem(cartMetaKey());

const defaultShipping = {
  stores: ["SportZone Nguyễn Huệ - Quận 1", "SportZone Landmark 81 - Bình Thạnh", "SportZone Phan Xích Long - Phú Nhuận"],
  methods: [
    { id: "express", name: "Giao nhanh trong ngày", fee: 30000, eta: "30 - 45 phút" },
    { id: "standard", name: "Giao tiêu chuẩn", fee: 15000, eta: "60 - 90 phút" },
  ],
};
export const getShippingConfig = () => read(SHIPPING_KEY, defaultShipping);
export const saveShippingConfig = (config) => {
  write(SHIPPING_KEY, config);
  window.dispatchEvent(new Event("shipping-config-updated"));
};

export const getVouchers = () => read(VOUCHER_KEY, []);
export const saveVoucher = (voucher) => {
  const vouchers = getVouchers();
  const saved = { ...voucher, code: voucher.code.trim().toUpperCase(), id: voucher.id || Date.now(), active: voucher.active !== false };
  write(VOUCHER_KEY, voucher.id ? vouchers.map((item) => item.id === voucher.id ? saved : item) : [saved, ...vouchers]);
  return saved;
};
export const deleteVoucher = (id) => write(VOUCHER_KEY, getVouchers().filter((item) => item.id !== id));
export const getSavedVoucherCodes = () => read(savedVoucherKey(), []);
export const saveVoucherToWallet = (code) => {
  const codes = getSavedVoucherCodes();
  if (!codes.includes(code)) write(savedVoucherKey(), [...codes, code]);
};

const defaultBanners = [
  {
    id: 1,
    label: "ƯU ĐÃI HOT",
    title: "Giảm đến 30% phụ kiện thể thao",
    description: "Lưu voucher và nâng cấp buổi tập với mức giá tốt hơn.",
    imageUrl: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=1920&auto=format&fit=crop",
    link: "/vouchers",
    position: "PROMOTION",
    featured: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 2,
    label: "HÀNG MỚI",
    title: "Giày chạy bộ và giày sân cỏ mới về",
    description: "Form nhẹ, đệm êm, bám sân tốt cho từng mục tiêu vận động.",
    imageUrl: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1920&auto=format&fit=crop",
    link: "/products",
    position: "NEW_PRODUCT",
    featured: false,
    active: true,
    sortOrder: 2,
  },
  {
    id: 3,
    label: "TẬP LUYỆN MỖI NGÀY",
    title: "Dụng cụ gym và yoga tại nhà",
    description: "Từ thảm tập đến tạ tay, mọi thứ bạn cần để duy trì thói quen khỏe mạnh.",
    imageUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=1920&auto=format&fit=crop",
    link: "/products?sale=true",
    position: "CONTENT",
    featured: false,
    active: true,
    sortOrder: 3,
  },
];
export const getCampaignBanners = () => read(BANNER_KEY, defaultBanners).map((item, index) => ({
  active: true,
  sortOrder: index + 1,
  position: index === 0 ? "PROMOTION" : index === 1 ? "NEW_PRODUCT" : "CONTENT",
  ...item,
}));
export const getBannersByPosition = (position) => getCampaignBanners()
  .filter((item) => item.active !== false && item.position === position)
  .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
export const saveCampaignBanner = (banner) => {
  const banners = getCampaignBanners();
  const saved = { ...banner, id: banner.id || Date.now() };
  write(BANNER_KEY, banner.id ? banners.map((item) => item.id === banner.id ? saved : item) : [...banners, saved]);
  return saved;
};
export const deleteCampaignBanner = (id) => write(BANNER_KEY, getCampaignBanners().filter((item) => item.id !== id));

export const notifyCartChanged = () => window.dispatchEvent(new Event("cart-updated"));
export const showToast = (message, type = "success") => window.dispatchEvent(new CustomEvent("app-toast", { detail: { message, type } }));

export const getThemeMode = () => localStorage.getItem(THEME_KEY) || "dark";
export const applyThemeMode = (mode = getThemeMode()) => {
  const nextMode = mode === "light" ? "light" : "dark";
  document.documentElement.classList.toggle("theme-light", nextMode === "light");
  document.documentElement.classList.toggle("theme-dark", nextMode !== "light");
  return nextMode;
};
export const saveThemeMode = (mode) => {
  const nextMode = mode === "light" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, nextMode);
  applyThemeMode(nextMode);
  window.dispatchEvent(new CustomEvent("theme-mode-updated", { detail: { mode: nextMode } }));
  return nextMode;
};
