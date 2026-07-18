import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
  return (
    <footer className="main-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand-name">
              Sport<span>Zone</span>
            </div>
            <p className="footer-tagline">Sẵn sàng bứt phá.</p>
            <p className="footer-desc">
              Cửa hàng thể thao hàng đầu Việt Nam. Chúng tôi cung cấp trang thiết bị thể thao chất lượng cao từ các thương hiệu uy tín toàn cầu.
            </p>
          </div>

          <div className="footer-links">
            <h4>Về SportZone</h4>
            <ul>
              <li><Link to="/about">Câu chuyện thương hiệu</Link></li>
              <li><a href="#">Sứ mệnh & Giá trị</a></li>
              <li><a href="#">Tuyển dụng</a></li>
              <li><Link to="/about">Liên hệ</Link></li>
            </ul>
          </div>

          <div className="footer-links">
            <h4>Hỗ Trợ Khách Hàng</h4>
            <ul>
              <li><Link to="/support">Trung tâm hỗ trợ</Link></li>
              <li><a href="#">Chính sách đổi trả</a></li>
              <li><a href="#">Tra cứu đơn hàng</a></li>
              <li><a href="#">Hướng dẫn chọn size</a></li>
            </ul>
          </div>

          <div className="footer-social">
            <h4>Theo Dõi Chúng Tôi</h4>
            <div className="social-icons">
              <a href="#" aria-label="Facebook"><i className="fa-brands fa-facebook-f"></i></a>
              <a href="#" aria-label="Instagram"><i className="fa-brands fa-instagram"></i></a>
              <a href="#" aria-label="YouTube"><i className="fa-brands fa-youtube"></i></a>
              <a href="#" aria-label="TikTok"><i className="fa-brands fa-tiktok"></i></a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} SportZone Việt Nam. Đã đăng ký bản quyền. |{" "}
            <a href="#" style={{ color: "#a8a8a8" }}>Chính sách bảo mật</a> |{" "}
            <a href="#" style={{ color: "#a8a8a8" }}>Điều khoản sử dụng</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
