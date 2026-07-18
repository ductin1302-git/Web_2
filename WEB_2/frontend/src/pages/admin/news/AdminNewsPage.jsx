import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import { deleteNews, fetchAdminNews, saveNews } from "../../../services/contentService";
import { uploadImageToCloudinary } from "../../../services/cloudinaryService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const EMPTY = { title: "", summary: "", imageUrl: "", content: "", active: true };

function AdminNewsPage() {
  const navigate = useNavigate();
  const [articles, setArticles] = useState([]);

  const loadNews = async () => {
    const response = await fetchAdminNews();
    setArticles(response.data || []);
  };

  useEffect(() => {
    loadNews().catch(() => showToast("Không tải được tin tức", "error"));
  }, []);

  const remove = async (id) => {
    if (!window.confirm("Xóa bài viết này?")) return;
    await deleteNews(id);
    await loadNews();
  };

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Quản trị nội dung</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Quản lý tin tức</h1>
            <p className="adm-page-subtitle">Tạo và cập nhật nội dung hiển thị cho khách hàng.</p>
          </div>
          <button className="adm-btn adm-btn--primary" onClick={() => navigate("/admin/news/create")}>
            <i className="fa-solid fa-plus"></i> Đăng tin
          </button>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.25rem" }}>
        <div>
          <div className="adm-panel">
            <div className="adm-panel-head">
              <span className="adm-panel-title"><i className="fa-regular fa-newspaper adm-text-violet"></i> Danh sách bài viết</span>
              <span className="adm-badge adm-badge--violet">{articles.length} bài</span>
            </div>
            <div className="adm-panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {articles.map((article) => (
                <div key={article.id} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: 12, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 12 }}>
                  {article.imageUrl && <img src={article.imageUrl} alt={article.title} style={{ width: 100, height: 75, objectFit: "cover", borderRadius: 8 }} />}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span className={`adm-badge ${article.active !== false ? 'adm-badge--emerald' : 'adm-badge--muted'}`}>
                        {article.active !== false ? "Công khai" : "Đã ẩn"}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "#e2e8f0" }}>{article.title}</div>
                    <div style={{ fontSize: "0.85rem", color: "#64748b", marginTop: 4 }}>{article.summary}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <button className="adm-btn adm-btn--indigo adm-btn--sm" onClick={() => navigate(`/admin/news/${article.id}/edit`, { state: { article } })}><i className="fa-solid fa-pen"></i></button>
                    <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => remove(article.id)}><i className="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              ))}
              {!articles.length && (
                <div className="adm-empty"><i className="fa-regular fa-newspaper"></i><p>Chưa có bài viết.</p></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminNewsPage;
