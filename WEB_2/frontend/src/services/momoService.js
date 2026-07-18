import axios from "axios";

const API_URL = "http://localhost:8900/api/payments/momo";

export const createMoMoPayment = async (orderId, amount, orderInfo) => {
  return await axios.post(`${API_URL}/create`, {
    orderId,
    amount,
    orderInfo,
  });
};
