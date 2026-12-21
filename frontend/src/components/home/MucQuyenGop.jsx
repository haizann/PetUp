import React from 'react';
import { ArrowRight, PawPrint } from 'lucide-react';

const VOLUNTEER_PHOTO =
  'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1200&q=85';

export default function MucQuyenGop({ onNavigate }) {
  return (
    <section className="home-section home-section--white leopet-volunteer">
      <div className="home-shell leopet-volunteer-grid">
        <div className="leopet-volunteer-media">
          <img
            src={VOLUNTEER_PHOTO}
            alt="Đồng hành cùng trung tâm cứu trợ thú cưng PetUp"
            loading="lazy"
          />
        </div>

        <div className="leopet-volunteer-copy">
          <div className="leopet-section-badge">
            <PawPrint size={18} />
          </div>
          <span className="home-eyebrow">Đồng hành cùng PetUp</span>
          <h2>Chung tay mang lại mái ấm cho các bé</h2>
          <p>
            Mỗi khoản quyên góp dù nhỏ hay một đơn hàng tại cửa hàng đều trực tiếp mang đến bữa ăn đủ đầy, thuốc men và nơi ở an toàn cho những chú chó mèo đang cần được bảo vệ tại Đà Nẵng.
          </p>
          <div className="leopet-hero-actions">
            <button
              type="button"
              className="leopet-btn leopet-btn--coral"
              onClick={() => onNavigate('donation')}
            >
              Quyên góp ngay <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="leopet-btn leopet-btn--navy-outline"
              onClick={() => onNavigate('contact')}
            >
              Liên hệ tình nguyện
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
