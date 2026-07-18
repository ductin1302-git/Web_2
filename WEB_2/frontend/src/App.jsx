import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { ToastContainer } from 'react-toastify';
import "react-toastify/dist/ReactToastify.css";
import "bootstrap/dist/css/bootstrap.min.css";
import PageTransition from "./components/common/PageTransition";
import SupportChatWidget from "./components/user/SupportChatWidget";

// User Pages
import HomePage from "./pages/user/home/HomePage";
import ProductListPage from "./pages/user/product/ProductListPage";
import ProductDetailPage from "./pages/user/product/ProductDetailPage";
import CartPage from "./pages/user/checkout/CartPage";
import CheckoutPage from "./pages/user/checkout/CheckoutPage";
import LoginPage from "./pages/user/auth/LoginPage";
import RegisterPage from "./pages/user/auth/RegisterPage";
import ForgotPasswordPage from "./pages/user/auth/ForgotPasswordPage";
import OrderHistoryPage from "./pages/user/order/OrderHistoryPage";
import OrderComplaintPage from "./pages/user/order/OrderComplaintPage";
import OrderReviewPage from "./pages/user/order/OrderReviewPage";
import PaymentResultPage from "./pages/user/checkout/PaymentResultPage";
import ProfilePage from "./pages/user/profile/ProfilePage";
import WishlistPage from "./pages/user/account/WishlistPage";
import NotificationPage from "./pages/user/support/NotificationPage";
import NewsPage from "./pages/user/news/NewsPage";
import NewsDetailPage from "./pages/user/news/NewsDetailPage";
import VoucherPage from "./pages/user/account/VoucherPage";
import AboutPage from "./pages/user/home/AboutPage";
import SupportPage from "./pages/user/support/SupportPage";

// Admin Pages
import DashboardPage from "./pages/admin/dashboard/DashboardPage";
import AdminProductPage from "./pages/admin/product/AdminProductPage";
import AdminCategoryPage from "./pages/admin/category/AdminCategoryPage";
import AdminOrderPage from "./pages/admin/order/AdminOrderPage";
import AdminUserPage from "./pages/admin/user/AdminUserPage";
import AdminNewsPage from "./pages/admin/news/AdminNewsPage";
import AdminComplaintPage from "./pages/admin/complaint/AdminComplaintPage";
import AdminShippingPage from "./pages/admin/shipping/AdminShippingPage";
import AdminVoucherPage from "./pages/admin/voucher/AdminVoucherPage";
import AdminBannerPage from "./pages/admin/banner/AdminBannerPage";
import AdminSupportPage from "./pages/admin/support/AdminSupportPage";
import AdminProfilePage from "./pages/admin/profile/AdminProfilePage";

// Admin Form / Detail Pages
import AdminProductFormPage from "./pages/admin/product/AdminProductFormPage";
import AdminCategoryFormPage from "./pages/admin/category/AdminCategoryFormPage";
import AdminOrderDetailPage from "./pages/admin/order/AdminOrderDetailPage";
import AdminNewsFormPage from "./pages/admin/news/AdminNewsFormPage";
import AdminVoucherFormPage from "./pages/admin/voucher/AdminVoucherFormPage";
import AdminBannerFormPage from "./pages/admin/banner/AdminBannerFormPage";
import AdminComplaintFormPage from "./pages/admin/complaint/AdminComplaintFormPage";
import AdminUserFormPage from "./pages/admin/user/AdminUserFormPage";

// Security
import ProtectedRoute from "./components/common/ProtectedRoute";
import { applyThemeMode, getThemeMode } from "./services/shopConfigService";

const ADMIN_FULL_ROLES = ["SUPER_ADMIN", "ADMIN"];
const STAFF_ROLES = [...ADMIN_FULL_ROLES, "STAFF", "ORDER_STAFF", "CONTENT_STAFF"];
const CUSTOMER_CARE_ROLES = [...ADMIN_FULL_ROLES, "CUSTOMER_CARE"];
const ADMIN_ENTRY_ROLES = [...STAFF_ROLES, "CUSTOMER_CARE"];

function UserSupportChatMount() {
  const location = useLocation();
  const hiddenPrefixes = ["/admin", "/login", "/register", "/forgot-password"];
  if (hiddenPrefixes.some((path) => location.pathname.startsWith(path))) return null;
  return <SupportChatWidget />;
}

function App() {
  const pages = {
    HomePage, ProductListPage, ProductDetailPage, CartPage, CheckoutPage,
    LoginPage, RegisterPage, ForgotPasswordPage, OrderHistoryPage, OrderComplaintPage, OrderReviewPage, PaymentResultPage,
    ProfilePage, WishlistPage, NotificationPage, NewsPage, NewsDetailPage, VoucherPage,
    AboutPage, SupportPage, DashboardPage, AdminProductPage, AdminCategoryPage,
    AdminOrderPage, AdminUserPage, AdminNewsPage, AdminComplaintPage, AdminShippingPage,
    AdminVoucherPage, AdminBannerPage, AdminSupportPage, AdminProfilePage,
    AdminProductFormPage, AdminCategoryFormPage, AdminOrderDetailPage, AdminNewsFormPage,
    AdminVoucherFormPage, AdminBannerFormPage, AdminComplaintFormPage, AdminUserFormPage,
    ProtectedRoute, PageTransition
  };

  Object.entries(pages).forEach(([name, comp]) => {
    if (comp === undefined) {
      console.error(`ERROR: Component ${name} is undefined!`);
    }
  });

  useEffect(() => {
    applyThemeMode(getThemeMode());
  }, []);

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />
      <BrowserRouter>
        <UserSupportChatMount />
        <PageTransition>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductListPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/news/:id" element={<NewsDetailPage />} />
            <Route path="/vouchers" element={<VoucherPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />

            {/* User Protected Routes */}
            <Route
              path="/cart"
              element={
                <ProtectedRoute>
                  <CartPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout"
              element={
                <ProtectedRoute>
                  <CheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrderHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route path="/orders/:orderId/complaint" element={<ProtectedRoute><OrderComplaintPage /></ProtectedRoute>} />
            <Route path="/orders/:orderId/review" element={<ProtectedRoute><OrderReviewPage /></ProtectedRoute>} />
            <Route
              path="/checkout/success"
              element={
                <ProtectedRoute>
                  <PaymentResultPage status="success" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout/fail"
              element={
                <ProtectedRoute>
                  <PaymentResultPage status="fail" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Protected Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={ADMIN_ENTRY_ROLES}><DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <ProtectedRoute allowedRoles={STAFF_ROLES}><AdminProductPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/products/create" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminProductFormPage /></ProtectedRoute>} />
            <Route path="/admin/products/:id/edit" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminProductFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute allowedRoles={STAFF_ROLES}><AdminCategoryPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/categories/create" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminCategoryFormPage /></ProtectedRoute>} />
            <Route path="/admin/categories/:id/edit" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminCategoryFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/orders"
              element={
                <ProtectedRoute allowedRoles={STAFF_ROLES}><AdminOrderPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/orders/:id" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminOrderDetailPage /></ProtectedRoute>} />

            <Route
              path="/admin/news"
              element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminNewsPage /></ProtectedRoute>}
            />
            <Route path="/admin/news/create" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminNewsFormPage /></ProtectedRoute>} />
            <Route path="/admin/news/:id/edit" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminNewsFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/complaints"
              element={<ProtectedRoute allowedRoles={CUSTOMER_CARE_ROLES}><AdminComplaintPage /></ProtectedRoute>}
            />
            <Route path="/admin/complaints/:id" element={<ProtectedRoute allowedRoles={CUSTOMER_CARE_ROLES}><AdminComplaintFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/shipping"
              element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminShippingPage /></ProtectedRoute>}
            />
            
            <Route
              path="/admin/vouchers"
              element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminVoucherPage /></ProtectedRoute>}
            />
            <Route path="/admin/vouchers/create" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminVoucherFormPage /></ProtectedRoute>} />
            <Route path="/admin/vouchers/:id/edit" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminVoucherFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/banners"
              element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminBannerPage /></ProtectedRoute>}
            />
            <Route path="/admin/banners/create" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminBannerFormPage /></ProtectedRoute>} />
            <Route path="/admin/banners/:id/edit" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminBannerFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/support"
              element={<ProtectedRoute allowedRoles={CUSTOMER_CARE_ROLES}><AdminSupportPage /></ProtectedRoute>}
            />
            
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={ADMIN_FULL_ROLES}><AdminUserPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/users/create" element={<ProtectedRoute allowedRoles={ADMIN_FULL_ROLES}><AdminUserFormPage /></ProtectedRoute>} />
            <Route path="/admin/users/:id/edit" element={<ProtectedRoute allowedRoles={ADMIN_FULL_ROLES}><AdminUserFormPage /></ProtectedRoute>} />

            <Route
              path="/admin/profile"
              element={
                <ProtectedRoute allowedRoles={ADMIN_ENTRY_ROLES}><AdminProfilePage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </PageTransition>
      </BrowserRouter>
    </>
  );
}

export default App;

