import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getNews } from "../../../services/contentService";
import UserLayout from "../../../layouts/UserLayout";
import "../home/BrandPages.css";

const fallbackNews =
  "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=85";

const stripHtml = (value = "") => String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const getExcerpt = (article) => {
  const text = stripHtml(article.summary || article.content || "");
  if (!text) return "Cập nhật xu hướng thể thao, luyện tập và lựa chọn trang bị phù hợp cùng SportZone.";
  return text.length > 120 ? `${text.slice(0, 120)}...` : text;
};

function NewsPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    getNews()
      .then((response) => setArticles(response.data || []))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, []);

  const filteredArticles = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return articles;
    return articles.filter((article) =>
      [article.title, article.summary, article.content].some((value) =>
        String(value || "").toLowerCase().includes(keyword),
      ),
    );
  }, [articles, query]);

  const featured = filteredArticles[0];
  const rest = filteredArticles.slice(1);

  return (
    <UserLayout>
      <main className="brand-page news-page">
        <section
          className="brand-hero news-hero"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1920&q=85')",
          }}
        >
          <div className="brand-hero-content">
            <span>SportZone Stories</span>
            <h1>Tin tức thể thao</h1>
            <p>Cập nhật xu hướng luyện tập, mẹo chọn đồ thể thao và các câu chuyện truyền cảm hứng.</p>
          </div>
        </section>

        <section className="brand-section news-shell">
          <div className="section-heading-left">
            <div>
              <span className="brand-kicker">Bài viết mới</span>
              <h2>Khám phá nội dung</h2>
            </div>
            <div className="content-search">
              <i className="fa-solid fa-magnifying-glass" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm bài viết..." />
            </div>
          </div>

          {loading ? (
            <div className="content-empty">Đang tải tin tức...</div>
          ) : filteredArticles.length === 0 ? (
            <div className="content-empty">
              <i className="fa-regular fa-newspaper" />
              <h3>Chưa có bài viết phù hợp</h3>
              <p>Hãy thử từ khóa khác hoặc quay lại sau.</p>
            </div>
          ) : (
            <>
              {featured && (
                <article className="featured-article">
                  <img src={featured.imageUrl || fallbackNews} alt={featured.title} />
                  <div>
                    <span>{featured.createdAt ? new Date(featured.createdAt).toLocaleDateString("vi-VN") : "Tin mới"}</span>
                    <h2>{featured.title}</h2>
                    <p>{getExcerpt(featured)}</p>
                    <Link to={`/news/${featured.id}`}>Đọc bài viết <i className="fa-solid fa-arrow-right" /></Link>
                  </div>
                </article>
              )}

              <div className="article-grid">
                {rest.map((article) => (
                  <article className="article-card" key={article.id}>
                    <img src={article.imageUrl || fallbackNews} alt={article.title} />
                    <div>
                      <small>{article.createdAt ? new Date(article.createdAt).toLocaleDateString("vi-VN") : ""}</small>
                      <h3>{article.title}</h3>
                      <p>{getExcerpt(article)}</p>
                      <Link to={`/news/${article.id}`}>Xem chi tiết</Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </UserLayout>
  );
}

export default NewsPage;
