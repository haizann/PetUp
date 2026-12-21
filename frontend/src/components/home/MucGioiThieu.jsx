import React from 'react';
import { ArrowRight, PawPrint } from 'lucide-react';

const ABOUT_PHOTO =
  'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1200&q=85';

export default function MucGioiThieu({ pets = [], petStats, donations = [], onNavigate }) {
  const caring =
    petStats?.dangChamSoc ??
    pets.filter((p) => ['DANG_DIEU_TRI', 'CHO_KHAM'].includes(p.trangThai)).length;
  const adopted =
    petStats?.daCoMaiAm ??
    pets.filter((p) => p.trangThai === 'DA_DUOC_NHAN_NUOI').length;
  const looking =
    petStats?.dangTimChu ??
    pets.filter((p) => p.trangThai === 'DANG_CHO_NHAN_NUOI').length;
  const donationTotal = donations
    .filter((item) => !item.trangThai || item.trangThai === 'DA_XAC_NHAN')
    .reduce((sum, item) => sum + (Number(item.soTien) || 0), 0);

  const stats = [
    { value: caring, label: 'bé đang được chăm sóc' },
    { value: adopted, label: 'bé đã có mái ấm' },
    { value: looking, label: 'bé đang tìm chủ' },
    {
      value: donationTotal ? `${(donationTotal / 1000000).toFixed(1)}M` : '0',
      label: 'đồng đã được ủng hộ'
    }
  ];

  return (
    <section className="home-section home-section--soft leopet-about" id="gioi-thieu">
      <div className="home-shell leopet-about-grid">
        <div className="leopet-about-media">
          <img
            src={ABOUT_PHOTO}
            alt="Chăm sóc chó mèo tại trung tâm cứu trợ PetUp"
            loading="lazy"
          />
        </div>

        <div className="leopet-about-copy">
          <div className="leopet-section-badge">
            <PawPrint size={18} />
          </div>
          <span className="home-eyebrow">Về trung tâm PetUp</span>
          <h2>
            Chúng mình chăm sóc các bé<br />
            bằng cả sự tận tâm.
          </h2>
          <p>
            PetUp là trung tâm cứu trợ chó mèo kết hợp cửa hàng sản phẩm thú cưng tại Đà Nẵng. Mỗi bé khi được tiếp nhận đều được khám sức khỏe, tiêm phòng, phục hồi thể chất và tìm kiếm mái ấm lâu dài.
          </p>

          <div className="leopet-stats-grid">
            {stats.map(({ value, label }) => (
              <div className="leopet-stat" key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          {onNavigate && (
            <button
              type="button"
              className="leopet-btn leopet-btn--teal"
              onClick={() => onNavigate('about')}
            >
              Tìm hiểu thêm <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
