import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { matchesAnyField } from "../../utils/adminSearch";

const adminActions = [
  { label: "Bảng điều khiển", path: "/admin", keywords: "bao cao thong ke doanh thu" },
  { label: "Sản phẩm", path: "/admin/products", keywords: "catalog ton kho gia sale bien the sku" },
  { label: "Danh mục", path: "/admin/categories", keywords: "category nhom san pham" },
  { label: "Đơn hàng", path: "/admin/orders", keywords: "order van don trang thai thanh toan hoan tien" },
  { label: "Người dùng", path: "/admin/users", keywords: "user khach hang staff admin phan quyen" },
  { label: "Tin tức", path: "/admin/news", keywords: "tin tuc blog bai viet" },
  { label: "Banner", path: "/admin/banners", keywords: "banner quang cao hinh anh" },
  { label: "Khiếu nại", path: "/admin/complaints", keywords: "doi tra complaint resolve" },
  { label: "Hỗ trợ", path: "/admin/support", keywords: "support ticket cham soc khach hang" },
  { label: "Vận chuyển", path: "/admin/shipping", keywords: "showroom shipping cua hang phi giao hang" },
  { label: "Hồ sơ admin", path: "/admin/profile", keywords: "profile ho so tai khoan cai dat dang xuat" },
];

function AdminGlobalSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return adminActions
      .filter((item) => matchesAnyField(item, query, [(value) => value.label, (value) => value.keywords, (value) => value.path]))
      .slice(0, 6);
  }, [query]);

  const goTo = (path) => {
    setQuery("");
    navigate(path);
  };

  return (
    <div style={{ position: "relative", minWidth: 320 }}>
      <div style={{ position: "relative" }}>
        <i className="fa-solid fa-magnifying-glass" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#64748b", fontSize: "0.85rem" }}></i>
        <input
          className="adm-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tìm nhanh chức năng admin..."
          style={{ width: "100%", paddingLeft: "36px", paddingRight: "16px", background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "8px" }}
        />
      </div>
      {results.length > 0 && (
        <div
          style={{
            position: "absolute",
            zIndex: 100,
            top: "calc(100% + 8px)",
            left: 0,
            right: 0,
            background: "#1e293b",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 10,
            overflow: "hidden",
            boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
          }}
        >
          {results.map((item) => (
            <button
              type="button"
              key={item.path}
              onClick={() => goTo(item.path)}
              style={{ 
                display: "block", 
                width: "100%", 
                textAlign: "left", 
                background: "transparent", 
                border: "none",
                borderBottom: "1px solid rgba(255,255,255,0.05)", 
                padding: "10px 14px",
                cursor: "pointer",
                transition: "background 0.2s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
            >
              <span style={{ display: "block", fontWeight: 600, color: "#e2e8f0", fontSize: "0.88rem" }}>{item.label}</span>
              <small style={{ display: "block", color: "#64748b", fontSize: "0.75rem", marginTop: 2 }}>{item.path}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminGlobalSearch;
