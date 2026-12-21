import React from 'react';
import { ArrowRight, ClipboardCheck, HandHeart, Search, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PROCESS_STEPS = [
  {
    num: '01',
    Icon: Search,
    title: 'Chọn bé phù hợp',
    text: 'Tìm hiểu tính cách, tình trạng sức khỏe, tiêm phòng và câu chuyện của từng bé trên hệ thống.'
  },
  {
    num: '02',
    Icon: ClipboardCheck,
    title: 'Gửi phiếu khảo sát',
    text: 'Điền thông tin liên hệ và điều kiện chăm sóc để trung tâm đánh giá mức độ phù hợp với bé.'
  },
  {
    num: '03',
    Icon: UserCheck,
    title: 'Trao đổi & duyệt hồ sơ',
    text: 'Đội ngũ cứu trợ liên hệ trao đổi trực tiếp và sắp xếp lịch hẹn đến trung tâm làm quen.'
  },
  {
    num: '04',
    Icon: HandHeart,
    title: 'Đón bé về nhà mới',
    text: 'Gặp gỡ tại trạm, ký cam kết chăm sóc lâu dài và đón người bạn mới về mái ấm yêu thương.'
  }
];

export default function MucQuyTrinh({ onNavigate }) {
  const navigate = useNavigate();

  const handleExplorePets = () => {
    if (onNavigate) {
      onNavigate('adoption');
    } else {
      navigate('/nhan-nuoi');
    }
  };

  return (
    <section className="home-section home-section--white home-process">
      <div className="home-shell">
        <div className="home-centered-heading">
          <span className="home-eyebrow">Quy trình minh bạch</span>
          <h2>Hành trình đón bé về nhà</h2>
          <p>
            Bốn bước rõ ràng, có trách nhiệm để đảm bảo mỗi bé đều tìm được gia đình phù hợp nhất.
          </p>
        </div>

        <div className="process-timeline-wrap">
          {/* Đường nối tuần tự giữa 4 bước (hiển thị trên desktop) */}
          <div className="process-timeline-track" aria-hidden="true" />

          <div className="leopet-service-grid">
            {PROCESS_STEPS.map(({ num, Icon, title, text }, idx) => (
              <article className="leopet-service-card" key={num}>
                {/* Số thứ tự lớn làm nền mờ */}
                <span className="process-card-watermark" aria-hidden="true">
                  {num}
                </span>

                {/* Nút tròn neo trên đường timeline + nhãn bước */}
                <div className="process-card-head">
                  <div className="leopet-service-icon">
                    <Icon size={24} strokeWidth={1.9} />
                  </div>
                  <span className="leopet-service-step">Bước {num}</span>
                </div>

                <h3>{title}</h3>
                <p>{text}</p>

                {/* Mũi tên nối giữa các thẻ trên desktop */}
                {idx < PROCESS_STEPS.length - 1 && (
                  <span className="process-step-connector" aria-hidden="true">
                    <ArrowRight size={14} />
                  </span>
                )}
              </article>
            ))}
          </div>
        </div>

        {/* Nút CTA cuối section */}
        <div className="process-cta-wrap">
          <button
            type="button"
            className="process-cta-btn"
            onClick={handleExplorePets}
          >
            <span>Khám phá các bé đang tìm chủ</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
