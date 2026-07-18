import axiosClient from "../api/axiosClient";
import {
  createSupportRequestApi,
  deleteAdminSupportRequestApi,
  deleteUserSupportRequestApi,
  fetchSupportMessagesApi,
  fetchSupportRequests,
  fetchUserSupportRequests,
  sendAdminSupportMessageApi,
  sendSupportMessageApi,
  updateSupportRequestApi,
  uploadSupportMediaApi,
} from "./commerceService";

export const getNews = () => axiosClient.get("/api/shop/news");
export const getNewsById = (id) => axiosClient.get(`/api/shop/news/${id}`);
export const fetchAdminNews = () => axiosClient.get("/api/shop/admin/news");
export const saveNews = (article) => {
  const payload = { ...article, active: article.active !== false };
  return article.id
    ? axiosClient.put(`/api/shop/admin/news/${article.id}`, payload)
    : axiosClient.post("/api/shop/admin/news", payload);
};
export const deleteNews = (id) => axiosClient.delete(`/api/shop/admin/news/${id}`);

export const getComplaints = async () => (await fetchSupportRequests()).data.filter(item => item.topic === "COMPLAINT");
export const uploadComplaintMedia = (file) => uploadSupportMediaApi(file);
export const createComplaint = (complaint) => createSupportRequestApi({
  userId: Number(complaint.userId), orderId: Number(complaint.orderId), name: complaint.userName,
  email: complaint.userName, topic: "COMPLAINT", priority: "HIGH",
  message: JSON.stringify({
    reason: complaint.reason,
    description: complaint.description,
    order: complaint.order,
    items: complaint.items || [],
    attachments: complaint.attachments || [],
  }),
});
export const updateComplaint = (id, changes) => updateSupportRequestApi(id, changes);
export const getSupportRequests = async () => (await fetchSupportRequests()).data.filter(item => item.topic !== "COMPLAINT");
export const createSupportRequest = (request) => createSupportRequestApi({ ...request, userId: request.userId ? Number(request.userId) : null });
export const updateSupportRequest = (id, changes) => updateSupportRequestApi(id, changes);
export const deleteUserSupportRequest = (userId, ticketId) => deleteUserSupportRequestApi(userId, ticketId);
export const deleteAdminSupportRequest = (ticketId) => deleteAdminSupportRequestApi(ticketId);
export const getUserSupportRequests = async (userId) => (await fetchUserSupportRequests(userId)).data.filter(item => item.topic !== "COMPLAINT");
export const getSupportMessages = async (ticketId) => (await fetchSupportMessagesApi(ticketId)).data;
export const sendSupportMessage = (ticketId, message) => sendSupportMessageApi(ticketId, message);
export const sendAdminSupportMessage = (ticketId, message) => sendAdminSupportMessageApi(ticketId, message);
