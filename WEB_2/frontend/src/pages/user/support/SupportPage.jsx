import { useState } from "react";
import UserLayout from "../../../layouts/UserLayout";
import "../home/BrandPages.css";

const faqs = [
  {
    q: "Làm sao kiểm tra trạng thái đơn hàng?",
    a: "Đăng nhập tài khoản, vào Lịch sử mua hàng để xem trạng thái xử lý, vận chuyển và các cập nhật mới nhất.",
  },
  {
    q: "Tôi có thể hủy hoặc đổi đơn không?",
    a: "Bạn nên liên hệ sớm khi đơn còn ở trạng thái chờ xác nhận. Đội hỗ trợ sẽ kiểm tra và phản hồi theo tình trạng đơn.",
  },
  {
    q: "Voucher được sử dụng như thế nào?",
    a: "Bạn lưu voucher tại trang ưu đãi, sau đó chọn mã đã lưu trong bước thanh toán để áp dụng giảm giá.",
  },
  {
    q: "Bao lâu thì nhận được phản hồi?",
    a: "Ticket hỗ trợ được lưu lại theo tài khoản. Trong giờ làm việc, đội hỗ trợ thường phản hồi trong vài phút.",
  },
];

function SupportPage() {
  const [open, setOpen] = useState(0);
  const openChat = () => window.dispatchEvent(new Event("support-chat-open"));

  return (
    <UserLayout>
      <main className="brand-page support-page">
        <section
          className="brand-hero support-hero"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1518611012118-696072aa579a?w=1920&q=85')",
          }}
        >
          <div className="brand-hero-content">
            <span>Hỗ trợ SportZone</span>
            <h1>Hỗ trợ nhanh, rõ ràng</h1>
            <p>
              Gửi câu hỏi, theo dõi phản hồi và tiếp tục mua sắm mà không mất nội dung trao đổi.
            </p>
            <button type="button" className="brand-primary-btn" onClick={openChat}>
              Mở chat hỗ trợ <i className="fa-solid fa-comments" />
            </button>
          </div>
        </section>

        <section className="brand-section support-channels">
          <article>
            <i className="fa-solid fa-phone" />
            <h3>Hotline</h3>
            <p>Trao đổi trực tiếp với tổng đài trong giờ làm việc.</p>
            <b>1900 1755</b>
          </article>
          <article>
            <i className="fa-solid fa-message" />
            <h3>Live chat</h3>
            <p>Gửi câu hỏi nhanh và nhận phản hồi ngay trên website.</p>
            <b>Online inbox</b>
          </article>
          <article>
            <i className="fa-solid fa-store" />
            <h3>Showroom</h3>
            <p>Nhận hỗ trợ trực tiếp tại cửa hàng gần nhất.</p>
            <b>50+ điểm bán</b>
          </article>
        </section>

        <section className="brand-section support-content">
          <div className="faq-column">
            <span className="brand-kicker">FAQ</span>
            <h2>Câu hỏi thường gặp</h2>
            <div className="faq-list">
              {faqs.map((faq, index) => (
                <button
                  type="button"
                  className={open === index ? "open" : ""}
                  onClick={() => setOpen(open === index ? -1 : index)}
                  key={faq.q}
                >
                  <span>
                    <b>{faq.q}</b>
                    {open === index && <p>{faq.a}</p>}
                  </span>
                  <i className={`fa-solid ${open === index ? "fa-minus" : "fa-plus"}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="support-cta-panel">
            <span className="brand-kicker">Live chat</span>
            <h2>Nói chuyện với SportZone</h2>
            <p>
              Khung chat sẽ mở ở góc dưới màn hình. Bạn có thể thu nhỏ, đổi cuộc trò chuyện
              và tiếp tục mua sắm mà không mất nội dung đang nhập.
            </p>
            <button type="button" onClick={openChat}>
              Bắt đầu chat <i className="fa-solid fa-paper-plane" />
            </button>
          </div>
        </section>
      </main>
    </UserLayout>
  );
}

export default SupportPage;
