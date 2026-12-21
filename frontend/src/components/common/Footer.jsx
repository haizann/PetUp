import React from 'react';
import { ArrowRight, Clock3, Mail, MapPin, PawPrint, Phone } from 'lucide-react';

export default function Footer({ setCurrentView }) {
  const goTo = (view) => {
    setCurrentView?.(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="public-footer" id="lien-he">
      <div className="footer-container">
        <div className="footer-grid">
          {/* Cột 1: Giới thiệu trung tâm */}
          <div className="footer-col">
            <button
              type="button"
              className="footer-brand"
              onClick={() => goTo('home')}
            >
              <span className="footer-brand-icon">
                <PawPrint size={20} strokeWidth={2} />
              </span>
              <span className="footer-brand-text">
                <span className="footer-brand-title">PetUp Đà Nẵng</span>
                <span className="footer-brand-sub">Trung tâm cứu trợ thú cưng</span>
              </span>
            </button>

            <p className="footer-desc">
              Nơi tiếp nhận, điều trị và tìm kiếm gia đình phù hợp cho những bé chó mèo bị bỏ rơi tại Đà Nẵng.
              Toàn bộ doanh thu từ cửa hàng và các khoản ủng hộ đều được dành cho việc chăm sóc các bé tại trạm.
            </p>

            <a href="tel:07630137553" className="footer-hotline">
              <Phone size={15} />
              <span>Cứu hộ khẩn cấp 24/7: <strong>07630137553</strong></span>
            </a>
          </div>

          {/* Cột 2: Điều hướng */}
          <div className="footer-col">
            <h4 className="footer-heading">Hoạt động</h4>
            <ul className="footer-links">
              <li><button type="button" onClick={() => goTo('home')}>Trang chủ</button></li>
              <li><button type="button" onClick={() => goTo('adoption')}>Nhận nuôi thú cưng</button></li>
              <li><button type="button" onClick={() => goTo('shop')}>Cửa hàng gây quỹ</button></li>
              <li><button type="button" onClick={() => goTo('donation')}>Quyên góp ủng hộ</button></li>
              <li><button type="button" onClick={() => goTo('about')}>Về PetUp</button></li>
              <li><button type="button" onClick={() => goTo('contact')}>Liên hệ</button></li>
            </ul>
          </div>

          {/* Cột 3: Thông tin liên hệ */}
          <div className="footer-col">
            <h4 className="footer-heading">Thông tin trạm</h4>
            <ul className="footer-contacts">
              <li>
                <MapPin size={16} className="contact-icon" />
                <span>48 Cao Thắng, Hải Châu, Đà Nẵng</span>
              </li>
              <li>
                <Phone size={16} className="contact-icon" />
                <span>
                  <a href="tel:07630137553">07630137553</a> (Tiếp nhận cứu hộ 24/7)
                </span>
              </li>
              <li>
                <Mail size={16} className="contact-icon" />
                <a href="mailto:nguyenvanhai.pg1610@gmail.com">nguyenvanhai.pg1610@gmail.com</a>
              </li>
              <li>
                <Clock3 size={16} className="contact-icon" />
                <span>Đón thăm &amp; nhận nuôi: 08:30 – 18:00 (Hằng ngày)</span>
              </li>
            </ul>
          </div>

          {/* Cột 4: Đồng hành cùng trung tâm */}
          <div className="footer-col">
            <h4 className="footer-heading">Chung tay vì các bé</h4>
            <p className="footer-support-text">
              Bạn có thể đóng góp trực tuyến qua Ngân hàng NCB hoặc gửi trực tiếp thức ăn, vật dụng chăm sóc tại trạm trong khung giờ mở cửa.
            </p>
            <button
              type="button"
              className="footer-donate-btn"
              onClick={() => goTo('donation')}
            >
              <span>Quyên góp ủng hộ</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 PetUp Đà Nẵng. Bảo lưu mọi quyền.</p>
          <p className="footer-bottom-note">Trung tâm Cứu trợ &amp; Chăm sóc Thú cưng tại Đà Nẵng</p>
        </div>
      </div>
    </footer>
  );
}
