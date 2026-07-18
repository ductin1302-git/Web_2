import { Link } from "react-router-dom";
import UserLayout from "../../../layouts/UserLayout";
import "./BrandPages.css";

const values = [
  {
    icon: "fa-medal",
    title: "Chất lượng chọn lọc",
    desc: "Sản phẩm được kiểm tra kỹ trước khi đưa lên kệ, ưu tiên độ bền, độ thoải mái và hiệu năng khi vận động.",
  },
  {
    icon: "fa-dumbbell",
    title: "Hiểu người tập",
    desc: "Tư vấn theo nhu cầu thực tế: chạy bộ, gym, bóng đá, yoga hay luyện tập hằng ngày.",
  },
  {
    icon: "fa-people-group",
    title: "Cộng đồng thể thao",
    desc: "SportZone muốn mỗi khách hàng đều tìm được động lực và trang bị phù hợp để bền bỉ hơn mỗi ngày.",
  },
  {
    icon: "fa-leaf",
    title: "Kinh doanh có trách nhiệm",
    desc: "Tối ưu vận hành, hạn chế lãng phí và xây dựng trải nghiệm mua sắm minh bạch.",
  },
];

const milestones = [
  { year: "2012", text: "Cửa hàng đầu tiên ra đời tại TP.HCM." },
  { year: "2016", text: "Mở rộng danh mục giày, đồ tập và phụ kiện thể thao." },
  { year: "2021", text: "Phát triển kênh bán hàng trực tuyến và chăm sóc khách hàng đa kênh." },
  { year: "Hôm nay", text: "Tiếp tục đồng hành cùng người yêu vận động trên toàn quốc." },
];

function AboutPage() {
  return (
    <UserLayout>
      <main className="brand-page">
        <section
          className="brand-hero about-hero"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1920&q=85')",
          }}
        >
          <div className="brand-hero-content">
            <span>Câu chuyện SportZone</span>
            <h1>Trang bị tốt hơn cho từng chuyển động</h1>
            <p>
              Chúng tôi xây dựng SportZone như một điểm đến đáng tin cậy cho người yêu thể thao:
              dễ chọn, dễ mua, dễ được hỗ trợ và luôn có sản phẩm phù hợp với mục tiêu luyện tập.
            </p>
            <Link to="/products" className="brand-primary-btn">
              Khám phá sản phẩm <i className="fa-solid fa-arrow-right" />
            </Link>
          </div>
        </section>

        <section className="brand-section brand-story">
          <div className="story-image">
            <img
              src="https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=900&q=85"
              alt="Người chạy bộ trên đường"
            />
          </div>
          <div className="story-content">
            <span className="brand-kicker">Về chúng tôi</span>
            <h2>Bắt đầu từ nhu cầu thật của người tập</h2>
            <p>
              SportZone không chỉ bán sản phẩm. Chúng tôi giúp khách hàng chọn đúng món đồ cho cách
              họ vận động, từ đôi giày chạy đầu tiên đến phụ kiện tập luyện mỗi ngày.
            </p>
            <blockquote>Trang bị đúng giúp bạn tự tin hơn, tập đều hơn và tiến bộ bền hơn.</blockquote>
            <p>
              Đội ngũ SportZone luôn ưu tiên trải nghiệm rõ ràng: hình ảnh sản phẩm đầy đủ, thông tin
              giá minh bạch, hỗ trợ nhanh và quy trình mua hàng thuận tiện.
            </p>
          </div>
        </section>

        <section className="brand-section brand-values">
          <div className="section-heading-left">
            <div>
              <span className="brand-kicker">Giá trị cốt lõi</span>
              <h2>Điều chúng tôi theo đuổi</h2>
            </div>
          </div>
          <div className="value-grid">
            {values.map((item) => (
              <article key={item.title}>
                <i className={`fa-solid ${item.icon}`} />
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="brand-section brand-timeline">
          <span className="brand-kicker">Hành trình</span>
          <h2>Dấu mốc phát triển</h2>
          <div className="timeline">
            {milestones.map((item) => (
              <div key={item.year}>
                <strong>{item.year}</strong>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </UserLayout>
  );
}

export default AboutPage;
