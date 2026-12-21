import React from 'react';
import {
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  HeartHandshake,
  Home,
  ShieldCheck,
  Stethoscope,
  Users
} from 'lucide-react';
import './huong-dan-nhan-nuoi.css';

const ADOPTION_REQUIREMENTS = [
  {
    icon: Home,
    title: 'Nơi ở an toàn & ổn định',
    description:
      'Có không gian sinh hoạt phù hợp, đảm bảo an toàn cho bé (nếu ở trọ hoặc chung cư cần được chủ nhà cho phép nuôi thú cưng).'
  },
  {
    icon: Users,
    title: 'Gia đình đồng thuận',
    description:
      'Các thành viên sống cùng đều đồng ý đón bé về nhà, sẵn sàng chia sẻ thời gian chăm sóc và kiên nhẫn giúp bé thích nghi.'
  },
  {
    icon: Stethoscope,
    title: 'Tự chủ tài chính & y tế',
    description:
      'Đảm bảo chi phí thức ăn, tiêm phòng nhắc lại định kỳ, khám chữa bệnh khi cần và cam kết không bỏ rơi hoặc chuyển nhượng bé.'
  },
  {
    icon: CheckCircle2,
    title: 'Cập nhật hậu nhận nuôi',
    description:
      'Đồng ý gửi báo cáo tình trạng sức khỏe, cân nặng và hình ảnh thực tế của bé vào các mốc 30, 60 và 90 ngày sau bàn giao.'
  }
];

const ADOPTION_STEPS = [
  {
    step: '01',
    icon: ClipboardList,
    title: 'Chọn bé & Gửi đơn khảo sát',
    description:
      'Tìm hiểu thông tin, sức khỏe của bé phù hợp rồi nhấn Đăng ký nhận nuôi và hoàn thành phiếu khảo sát điều kiện chăm sóc.'
  },
  {
    step: '02',
    icon: FileCheck2,
    title: 'Trung tâm xét duyệt hồ sơ',
    description:
      'Đội ngũ PetUp xem xét phiếu đăng ký và có thể liên hệ trao đổi trực tiếp để đảm bảo môi trường sống phù hợp nhất với bé.'
  },
  {
    step: '03',
    icon: HeartHandshake,
    title: 'Hẹn lịch & Bàn giao thú cưng',
    description:
      'Sau khi hồ sơ được duyệt, bạn đến trung tâm nhận bé, ký cam kết chăm sóc lâu dài và nhận đầy đủ thông tin y tế, tiêm phòng.'
  },
  {
    step: '04',
    icon: ShieldCheck,
    title: 'Đồng hành 30 / 60 / 90 ngày',
    description:
      'Hệ thống tự động mở 3 kỳ báo cáo sau ngày bàn giao để bạn cập nhật hình ảnh, cân nặng và nhận hỗ trợ từ đội ngũ PetUp.'
  }
];

export default function MucHuongDanNhanNuoi({ compact = false }) {
  return (
    <section
      className={`adopt-guide ${compact ? 'adopt-guide--compact' : ''}`}
      aria-labelledby="adopt-guide-heading"
    >
      <div className="adopt-guide-head">
        <span className="adopt-guide-eyebrow">Hướng dẫn nhận nuôi</span>
        <h2 id="adopt-guide-heading">Yêu cầu &amp; Quy trình nhận nuôi tại PetUp</h2>
        <p>
          Để mỗi bé tìm được mái ấm an toàn và gắn bó lâu dài, PetUp áp dụng tiêu chí nhận nuôi rõ ràng cùng quy trình 4 bước minh bạch.
        </p>
      </div>

      <div className="adopt-guide-layout">
        <div className="adopt-guide-block">
          <div className="adopt-guide-block-head">
            <span className="adopt-guide-pill adopt-guide-pill--mint">Điều kiện cần thiết</span>
            <h3>Yêu cầu dành cho người nhận nuôi</h3>
          </div>

          <div className="adopt-guide-req-grid">
            {ADOPTION_REQUIREMENTS.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="adopt-guide-req-card">
                  <div className="adopt-guide-req-icon">
                    <Icon size={18} />
                  </div>
                  <div className="adopt-guide-req-body">
                    <h4>{item.title}</h4>
                    <p>{item.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="adopt-guide-block">
          <div className="adopt-guide-block-head">
            <span className="adopt-guide-pill adopt-guide-pill--coral">4 bước minh bạch</span>
            <h3>Quy trình nhận nuôi thú cưng</h3>
          </div>

          <ol className="adopt-guide-steps">
            {ADOPTION_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.step} className="adopt-guide-step-card">
                  <div className="adopt-guide-step-top">
                    <span className="adopt-guide-step-num">Bước {item.step}</span>
                    <span className="adopt-guide-step-icon">
                      <Icon size={16} />
                    </span>
                  </div>
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
