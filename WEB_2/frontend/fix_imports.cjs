const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

// Map of original path -> new path (relative to src)
// We already moved them, so we just map the NEW paths to themselves to compute relative paths,
// but wait, we need to know the OLD relative paths to recognize what the broken imports were aiming at.
// Actually, it's easier: just look at every file, find imports starting with '.', resolve them based on the CURRENT path,
// if they resolve to something that does NOT exist, maybe they need to be fixed?
// No, the easiest way is to re-run the exact same logic but assume the file is ALREADY in its final location.
// Wait! If the file is already moved, resolving its original broken import (like '../../services') from the NEW location
// will point to the WRONG place! 
// e.g. from `pages/user/account/VoucherPage.jsx`, `../../services` points to `pages/user/services` which doesn't exist.
// So we can't easily auto-fix them without knowing where they were.

// Let's just do a global replace for common broken paths.
// Since all pages moved one level deeper:
// - `pages/admin/*` moved to `pages/admin/<domain>/*`
// - `pages/user/*` moved to `pages/user/<domain>/*`
// Any import starting with `../../` in these files that was supposed to go to `src/*` (like `../../services`, `../../layouts`, `../../components`, `../../styles`) is now broken and needs to be `../../../`.

function fixImportsInDir(dir) {
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const absFile = path.join(dir, file);
    if (fs.statSync(absFile).isDirectory()) {
      fixImportsInDir(absFile);
    } else if (absFile.endsWith('.jsx') || absFile.endsWith('.js') || absFile.endsWith('.css')) {
      let content = fs.readFileSync(absFile, 'utf8');
      
      // Fix multi-line imports that were missed (like ../../services -> ../../../services)
      // Only do this if the file is 3 levels deep from src (e.g. src/pages/user/account/VoucherPage.jsx is 4 levels deep from root, 3 from src)
      const relToSrc = path.relative(srcDir, absFile).replace(/\\/g, '/');
      const depth = relToSrc.split('/').length - 1; 
      
      if (depth >= 3) {
        // Replace ../../(services|layouts|styles|components) with ../../../$1
        // But only if it's currently broken.
        content = content.replace(/(['"])\.\.\/\.\.\/(services|layouts|styles|components)/g, '$1../../../$2');
      }

      if (depth === 2) {
        // E.g. src/components/layout/Navbar.jsx
        // if it imports ../../services, it should be ../../services (wait, depth 2: src/components/layout -> ../../ goes to src. So ../../ is correct!)
        // So we only fix depth >= 3 files (like src/pages/user/account/VoucherPage.jsx)
      }

      fs.writeFileSync(absFile, content, 'utf8');
    }
  });
}

fixImportsInDir(path.join(srcDir, 'pages'));

// Also we need to fix `App.jsx`. In App.jsx, the imports for pages need to be updated.
// e.g. import VoucherPage from "./pages/user/VoucherPage"; -> "./pages/user/account/VoucherPage"
const appPath = path.join(srcDir, 'App.jsx');
let appContent = fs.readFileSync(appPath, 'utf8');
const moveMap = {
  // Admin Pages
  'pages/admin/DashboardPage': 'pages/admin/dashboard/DashboardPage',
  'pages/admin/AdminBannerPage': 'pages/admin/banner/AdminBannerPage',
  'pages/admin/AdminBannerFormPage': 'pages/admin/banner/AdminBannerFormPage',
  'pages/admin/AdminCategoryPage': 'pages/admin/category/AdminCategoryPage',
  'pages/admin/AdminCategoryFormPage': 'pages/admin/category/AdminCategoryFormPage',
  'pages/admin/AdminComplaintPage': 'pages/admin/complaint/AdminComplaintPage',
  'pages/admin/AdminComplaintFormPage': 'pages/admin/complaint/AdminComplaintFormPage',
  'pages/admin/AdminNewsPage': 'pages/admin/news/AdminNewsPage',
  'pages/admin/AdminNewsFormPage': 'pages/admin/news/AdminNewsFormPage',
  'pages/admin/AdminOrderPage': 'pages/admin/order/AdminOrderPage',
  'pages/admin/AdminOrderDetailPage': 'pages/admin/order/AdminOrderDetailPage',
  'pages/admin/AdminProductPage': 'pages/admin/product/AdminProductPage',
  'pages/admin/AdminProductFormPage': 'pages/admin/product/AdminProductFormPage',
  'pages/admin/AdminShippingPage': 'pages/admin/shipping/AdminShippingPage',
  'pages/admin/AdminSupportPage': 'pages/admin/support/AdminSupportPage',
  'pages/admin/AdminUserPage': 'pages/admin/user/AdminUserPage',
  'pages/admin/AdminUserFormPage': 'pages/admin/user/AdminUserFormPage',
  'pages/admin/AdminVoucherPage': 'pages/admin/voucher/AdminVoucherPage',
  'pages/admin/AdminVoucherFormPage': 'pages/admin/voucher/AdminVoucherFormPage',
  'pages/admin/AdminProfilePage': 'pages/admin/profile/AdminProfilePage',

  // User Pages
  'pages/user/HomePage': 'pages/user/home/HomePage',
  'pages/user/AboutPage': 'pages/user/home/AboutPage',
  'pages/user/LoginPage': 'pages/user/auth/LoginPage',
  'pages/user/RegisterPage': 'pages/user/auth/RegisterPage',
  'pages/user/ForgotPasswordPage': 'pages/user/auth/ForgotPasswordPage',
  'pages/user/ProfilePage': 'pages/user/profile/ProfilePage',
  'pages/user/ProductListPage': 'pages/user/product/ProductListPage',
  'pages/user/ProductDetailPage': 'pages/user/product/ProductDetailPage',
  'pages/user/CartPage': 'pages/user/checkout/CartPage',
  'pages/user/CheckoutPage': 'pages/user/checkout/CheckoutPage',
  'pages/user/PaymentResultPage': 'pages/user/checkout/PaymentResultPage',
  'pages/user/OrderHistoryPage': 'pages/user/order/OrderHistoryPage',
  'pages/user/OrderComplaintPage': 'pages/user/order/OrderComplaintPage',
  'pages/user/OrderReviewPage': 'pages/user/order/OrderReviewPage',
  'pages/user/NewsPage': 'pages/user/news/NewsPage',
  'pages/user/NewsDetailPage': 'pages/user/news/NewsDetailPage',
  'pages/user/SupportPage': 'pages/user/support/SupportPage',
  'pages/user/NotificationPage': 'pages/user/support/NotificationPage',
  'pages/user/VoucherPage': 'pages/user/account/VoucherPage',
  'pages/user/WishlistPage': 'pages/user/account/WishlistPage',
};

// Also we need to fix components imports in App.jsx and layouts
// App.jsx is at root.
// components/PageTransition -> components/common/PageTransition
const componentMoveMap = {
  'components/PageTransition': 'components/common/PageTransition',
  'components/ProtectedRoute': 'components/common/ProtectedRoute',
  'components/AdminSidebar': 'components/admin/AdminSidebar',
  'components/Navbar': 'components/layout/Navbar',
  'components/Footer': 'components/layout/Footer',
};

for (const [oldPath, newPath] of Object.entries({...moveMap, ...componentMoveMap})) {
  appContent = appContent.replace(new RegExp(`(['"])\\.\\/${oldPath}(['"])`, 'g'), `$1./${newPath}$2`);
}
fs.writeFileSync(appPath, appContent, 'utf8');

// Fix Layouts
const layouts = ['layouts/AdminLayout.jsx', 'layouts/UserLayout.jsx'];
layouts.forEach(layout => {
  const lp = path.join(srcDir, layout);
  if (fs.existsSync(lp)) {
    let content = fs.readFileSync(lp, 'utf8');
    content = content.replace(/(['"])\.\.\/components\/(Navbar|Footer|AdminSidebar)(['"])/g, (match, p1, component, p2) => {
      if (component === 'Navbar' || component === 'Footer') return `${p1}../components/layout/${component}${p2}`;
      if (component === 'AdminSidebar') return `${p1}../components/admin/${component}${p2}`;
      return match;
    });
    fs.writeFileSync(lp, content, 'utf8');
  }
});

console.log("Fixed missing multi-line imports and App.jsx routing!");
