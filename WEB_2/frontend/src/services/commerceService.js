import axiosClient from "../api/axiosClient";
import { uploadImageToCloudinary, uploadMediaToCloudinary } from "./cloudinaryService";

export const fetchVouchers = (admin = false) => axiosClient.get(`/api/shop/${admin ? "admin/" : ""}vouchers`);
export const createVoucherApi = (voucher) => axiosClient.post("/api/shop/admin/vouchers", voucher);
export const updateVoucherApi = (id, voucher) => axiosClient.put(`/api/shop/admin/vouchers/${id}`, voucher);
export const deleteVoucherApi = (id) => axiosClient.delete(`/api/shop/admin/vouchers/${id}`);
export const fetchSavedVouchers = (userId) => axiosClient.get(`/api/shop/vouchers/wallet/${userId}`);
export const saveVoucherWalletApi = (userId, voucherId) => axiosClient.post(`/api/shop/vouchers/wallet/${userId}/${voucherId}`);
export const removeSavedVoucherApi = (userId, voucherId) => axiosClient.delete(`/api/shop/vouchers/wallet/${userId}/${voucherId}`);

const absoluteMedia = (url) => url?.startsWith("/api/") ? `http://localhost:8900${url}` : url;
export const fetchBanners = async (admin = false) => {
  const response = await axiosClient.get(`/api/shop/${admin ? "admin/" : ""}banners`);
  return { ...response, data: response.data.map(item => ({ ...item, imageUrl: absoluteMedia(item.imageUrl) })) };
};
export const saveBannerApi = (banner) => banner.id
  ? axiosClient.put(`/api/shop/admin/banners/${banner.id}`, banner)
  : axiosClient.post("/api/shop/admin/banners", banner);
export const deleteBannerApi = (id) => axiosClient.delete(`/api/shop/admin/banners/${id}`);
export const uploadBannerApi = async (file) => {
  const url = await uploadImageToCloudinary(file, "banners");
  return { data: { url } };
};

export const createSupportRequestApi = (ticket) => axiosClient.post("/api/shop/support", ticket);
export const uploadSupportMediaApi = async (file) => {
  const media = await uploadMediaToCloudinary(file, "support");
  return { data: { url: media.secureUrl, type: media.type, name: media.name, publicId: media.publicId } };
};
export const fetchSupportRequests = () => axiosClient.get("/api/shop/admin/support");
export const fetchUserSupportRequests = (userId) => axiosClient.get(`/api/shop/support/user/${userId}`);
export const updateSupportRequestApi = (id, changes) => axiosClient.put(`/api/shop/admin/support/${id}`, changes);
export const deleteUserSupportRequestApi = (userId, ticketId) => axiosClient.delete(`/api/shop/support/user/${userId}/${ticketId}`);
export const deleteAdminSupportRequestApi = (ticketId) => axiosClient.delete(`/api/shop/admin/support/${ticketId}`);
export const fetchSupportMessagesApi = (ticketId) => axiosClient.get(`/api/shop/support/${ticketId}/messages`);
export const sendSupportMessageApi = (ticketId, payload) => axiosClient.post(`/api/shop/support/${ticketId}/messages`, payload);
export const sendAdminSupportMessageApi = (ticketId, payload) => axiosClient.post(`/api/shop/admin/support/${ticketId}/messages`, payload);
export const fetchShippingConfig = (admin = false) => axiosClient.get(`/api/shop/${admin ? "admin/" : ""}shipping/config`);
export const saveShippingConfigApi = (config) => axiosClient.put("/api/shop/admin/shipping/config", config);
