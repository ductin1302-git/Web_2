const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

// Map of original path -> new path (relative to src)
const moveMap = {
  // Components
  'components/AdminSidebar.jsx': 'components/admin/AdminSidebar.jsx',
  'components/AdminGlobalSearch.jsx': 'components/admin/AdminGlobalSearch.jsx',
  'components/AdminSupportChatWidget.jsx': 'components/admin/AdminSupportChatWidget.jsx',
  'components/Navbar.jsx': 'components/layout/Navbar.jsx',
  'components/Footer.jsx': 'components/layout/Footer.jsx',
  'components/Footer.css': 'components/layout/Footer.css',
  'components/SupportChatWidget.jsx': 'components/user/SupportChatWidget.jsx',
  'components/PageTransition.jsx': 'components/common/PageTransition.jsx',
  'components/PageTransition.css': 'components/common/PageTransition.css',
  'components/ProtectedRoute.jsx': 'components/common/ProtectedRoute.jsx',

  // Admin Pages
  'pages/admin/DashboardPage.jsx': 'pages/admin/dashboard/DashboardPage.jsx',
  'pages/admin/AdminBannerPage.jsx': 'pages/admin/banner/AdminBannerPage.jsx',
  'pages/admin/AdminBannerFormPage.jsx': 'pages/admin/banner/AdminBannerFormPage.jsx',
  'pages/admin/AdminCategoryPage.jsx': 'pages/admin/category/AdminCategoryPage.jsx',
  'pages/admin/AdminCategoryFormPage.jsx': 'pages/admin/category/AdminCategoryFormPage.jsx',
  'pages/admin/AdminComplaintPage.jsx': 'pages/admin/complaint/AdminComplaintPage.jsx',
  'pages/admin/AdminComplaintFormPage.jsx': 'pages/admin/complaint/AdminComplaintFormPage.jsx',
  'pages/admin/AdminNewsPage.jsx': 'pages/admin/news/AdminNewsPage.jsx',
  'pages/admin/AdminNewsFormPage.jsx': 'pages/admin/news/AdminNewsFormPage.jsx',
  'pages/admin/AdminOrderPage.jsx': 'pages/admin/order/AdminOrderPage.jsx',
  'pages/admin/AdminOrderDetailPage.jsx': 'pages/admin/order/AdminOrderDetailPage.jsx',
  'pages/admin/AdminProductPage.jsx': 'pages/admin/product/AdminProductPage.jsx',
  'pages/admin/AdminProductFormPage.jsx': 'pages/admin/product/AdminProductFormPage.jsx',
  'pages/admin/AdminShippingPage.jsx': 'pages/admin/shipping/AdminShippingPage.jsx',
  'pages/admin/AdminSupportPage.jsx': 'pages/admin/support/AdminSupportPage.jsx',
  'pages/admin/AdminUserPage.jsx': 'pages/admin/user/AdminUserPage.jsx',
  'pages/admin/AdminUserFormPage.jsx': 'pages/admin/user/AdminUserFormPage.jsx',
  'pages/admin/AdminVoucherPage.jsx': 'pages/admin/voucher/AdminVoucherPage.jsx',
  'pages/admin/AdminVoucherFormPage.jsx': 'pages/admin/voucher/AdminVoucherFormPage.jsx',
  'pages/admin/AdminProfilePage.jsx': 'pages/admin/profile/AdminProfilePage.jsx',

  // User Pages
  'pages/user/HomePage.jsx': 'pages/user/home/HomePage.jsx',
  'pages/user/HomePage.css': 'pages/user/home/HomePage.css',
  'pages/user/AboutPage.jsx': 'pages/user/home/AboutPage.jsx',
  'pages/user/BrandPages.css': 'pages/user/home/BrandPages.css',
  
  'pages/user/LoginPage.jsx': 'pages/user/auth/LoginPage.jsx',
  'pages/user/RegisterPage.jsx': 'pages/user/auth/RegisterPage.jsx',
  'pages/user/ForgotPasswordPage.jsx': 'pages/user/auth/ForgotPasswordPage.jsx',
  
  'pages/user/ProfilePage.jsx': 'pages/user/profile/ProfilePage.jsx',
  'pages/user/ProfilePage.css': 'pages/user/profile/ProfilePage.css',
  
  'pages/user/ProductListPage.jsx': 'pages/user/product/ProductListPage.jsx',
  'pages/user/ProductListPage.css': 'pages/user/product/ProductListPage.css',
  'pages/user/ProductDetailPage.jsx': 'pages/user/product/ProductDetailPage.jsx',
  'pages/user/ProductDetailPage.css': 'pages/user/product/ProductDetailPage.css',
  
  'pages/user/CartPage.jsx': 'pages/user/checkout/CartPage.jsx',
  'pages/user/CheckoutPage.jsx': 'pages/user/checkout/CheckoutPage.jsx',
  'pages/user/CheckoutPage.css': 'pages/user/checkout/CheckoutPage.css',
  'pages/user/PaymentResultPage.jsx': 'pages/user/checkout/PaymentResultPage.jsx',
  
  'pages/user/OrderHistoryPage.jsx': 'pages/user/order/OrderHistoryPage.jsx',
  'pages/user/OrderComplaintPage.jsx': 'pages/user/order/OrderComplaintPage.jsx',
  'pages/user/OrderReviewPage.jsx': 'pages/user/order/OrderReviewPage.jsx',
  
  'pages/user/NewsPage.jsx': 'pages/user/news/NewsPage.jsx',
  'pages/user/NewsDetailPage.jsx': 'pages/user/news/NewsDetailPage.jsx',
  
  'pages/user/SupportPage.jsx': 'pages/user/support/SupportPage.jsx',
  'pages/user/NotificationPage.jsx': 'pages/user/support/NotificationPage.jsx',
  'pages/user/NotificationPage.css': 'pages/user/support/NotificationPage.css',
  
  'pages/user/VoucherPage.jsx': 'pages/user/account/VoucherPage.jsx',
  'pages/user/VoucherPage.css': 'pages/user/account/VoucherPage.css',
  'pages/user/WishlistPage.jsx': 'pages/user/account/WishlistPage.jsx',
  'pages/user/WishlistPage.css': 'pages/user/account/WishlistPage.css',
};

function getAbsPath(currentFileRelative, importPath) {
  const currentDir = path.dirname(currentFileRelative);
  return path.normalize(path.join(currentDir, importPath)).replace(/\\/g, '/');
}

function getRelativePath(fromRelative, toRelative) {
  let rel = path.relative(path.dirname(fromRelative), toRelative).replace(/\\/g, '/');
  if (!rel.startsWith('.')) rel = './' + rel;
  return rel;
}

function getAllFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllFiles(file));
    } else if (file.endsWith('.jsx') || file.endsWith('.js') || file.endsWith('.css')) {
      results.push(file);
    }
  });
  return results;
}

const allSrcFiles = getAllFiles(srcDir);

allSrcFiles.forEach(absFile => {
  const relPath = path.relative(srcDir, absFile).replace(/\\/g, '/');
  const finalRelPath = moveMap[relPath] || relPath;
  
  let content = fs.readFileSync(absFile, 'utf8');
  let changed = false;

  const importRegex = /(?:import\s+.*?from\s+|import\s+|require\s*\(\s*)['"]([^'"]+)['"]/g;
  
  content = content.replace(importRegex, (match, importString) => {
    if (importString.startsWith('.')) {
      const resolvedAbsTarget = getAbsPath(relPath, importString);
      
      let targetFinal = null;
      if (moveMap[resolvedAbsTarget]) {
        targetFinal = moveMap[resolvedAbsTarget];
      } else if (moveMap[resolvedAbsTarget + '.jsx']) {
        targetFinal = moveMap[resolvedAbsTarget + '.jsx'];
      } else if (moveMap[resolvedAbsTarget + '.js']) {
        targetFinal = moveMap[resolvedAbsTarget + '.js'];
      } else if (moveMap[resolvedAbsTarget + '.css']) {
        targetFinal = moveMap[resolvedAbsTarget + '.css'];
      } else {
        targetFinal = resolvedAbsTarget;
      }

      let newImportStr = getRelativePath(finalRelPath, targetFinal);
      
      if (!importString.endsWith('.jsx') && !importString.endsWith('.js') && !importString.endsWith('.css')) {
        newImportStr = newImportStr.replace(/\.jsx?$/, '');
      }

      if (newImportStr !== importString) {
        changed = true;
        return match.replace(importString, newImportStr);
      }
    }
    return match;
  });

  if (changed) {
    fs.writeFileSync(absFile, content, 'utf8');
  }
});

for (const [oldRel, newRel] of Object.entries(moveMap)) {
  const oldAbs = path.join(srcDir, oldRel);
  const newAbs = path.join(srcDir, newRel);
  
  if (fs.existsSync(oldAbs)) {
    fs.mkdirSync(path.dirname(newAbs), { recursive: true });
    fs.renameSync(oldAbs, newAbs);
    console.log(`Moved ${oldRel} -> ${newRel}`);
  }
}
