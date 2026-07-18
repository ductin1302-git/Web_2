import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import UserLayout from "../../../layouts/UserLayout";
import { getNewsById } from "../../../services/contentService";

function NewsDetailPage() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getNewsById(id)
      .then((response) => setArticle(response.data))
      .catch(() => setArticle(null))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <UserLayout>
      <div className="container py-5">
        {loading ? (
          <div className="text-center text-muted py-5">Đang tải bài viết...</div>
        ) : !article ? (
          <div className="alert alert-warning text-center">Bài viết không tồn tại. <Link to="/news">Quay lại tin tức</Link></div>
        ) : (
          <article className="mx-auto" style={{ maxWidth: 900 }}>
            <Link to="/news" className="text-decoration-none fw-semibold" style={{ color: "#FF6B00" }}><i className="fa-solid fa-arrow-left me-2"></i>Quay lại tin tức</Link>
            <header className="text-center my-4">
              <small className="fw-bold" style={{ color: "#FF6B00" }}>{article.createdAt ? new Date(article.createdAt).toLocaleDateString("vi-VN") : ""}</small>
              <h1 className="display-5 fw-bold mt-2 text-white">{article.title}</h1>
              <p className="lead" style={{ color: "#a8a8a8" }}>{article.summary}</p>
            </header>
            {article.imageUrl && <img src={article.imageUrl} alt={article.title} className="w-100 rounded-4 shadow-sm mb-4" style={{ maxHeight: 520, objectFit: "cover" }} />}
            <div className="content fs-5 lh-lg mb-5 text-white" dangerouslySetInnerHTML={{ __html: article.content }}></div>
          </article>
        )}
      </div>
    </UserLayout>
  );
}

export default NewsDetailPage;
