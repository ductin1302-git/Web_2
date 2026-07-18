import { useSearchParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import UserLayout from "../../../layouts/UserLayout";
import FullScreenLoader from "../../../components/common/FullScreenLoader";

function PaymentResultPage({ status }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get("orderId");
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    if (status === "success") {
      setShowLoader(true);
      const timer = setTimeout(() => {
        navigate("/orders");
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [status, navigate]);

  return (
    <UserLayout>
      {showLoader && <FullScreenLoader message="Thanh toán MoMo thành công! Đang chuyển hướng..." />}
      <div className="container py-5 text-center" style={{ minHeight: "60vh" }}>
        {status === "success" ? (
          <>
            <i className="fa-solid fa-circle-check text-success" style={{ fontSize: "64px" }}></i>
            <h2 className="mt-4 mb-3">Thanh toán thành công!</h2>
            <p className="text-muted mb-4">
              Đơn hàng {orderId ? `#${orderId}` : ""} đã thanh toán MoMo thành công và được hệ thống xác nhận tự động.
            </p>
          </>
        ) : (
          <>
            <i className="fa-solid fa-circle-xmark text-danger" style={{ fontSize: "64px" }}></i>
            <h2 className="mt-4 mb-3">Thanh toán không thành công</h2>
            <p className="text-muted mb-4">
              Đơn hàng {orderId ? `#${orderId}` : ""} vẫn được giữ lại. Vào lịch sử đơn hàng để thanh toán lại đúng đơn này.
            </p>
          </>
        )}
        <div className="d-flex justify-content-center gap-3">
          <button className="btn btn-primary px-4 py-2" onClick={() => navigate("/orders")}>
            <i className="fa-solid fa-file-invoice"></i> Xem đơn hàng
          </button>
          {status !== "success" && (
            <button className="btn btn-danger px-4 py-2" onClick={() => navigate("/orders")}>
              <i className="fa-solid fa-credit-card"></i> Thanh toán lại
            </button>
          )}
          <button className="btn btn-outline-secondary px-4 py-2" onClick={() => navigate("/")}>
            <i className="fa-solid fa-store"></i> Tiếp tục mua sắm
          </button>
        </div>
      </div>
    </UserLayout>
  );
}

export default PaymentResultPage;
