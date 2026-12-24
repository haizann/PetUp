import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Heart,
  HeartHandshake,
  Home,
  Loader2,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  X
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';
import './trang-gioi-thieu.css';

const FALLBACK_PET_IMG =
  'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80';

function getPrimaryPetImage(hinhAnh) {
  if (!hinhAnh) return FALLBACK_PET_IMG;
  return String(hinhAnh).split(',')[0].trim() || FALLBACK_PET_IMG;
}

function formatAgeGroup(nhomTuoi) {
  switch (nhomTuoi) {
    case 'BE_CON':
      return 'Bé con';
    case 'TRUONG_THANH':
      return 'Trưởng thành';
    case 'LON_TUOI':
      return 'Lớn tuổi';
    default:
      return null;
  }
}

function formatGender(gioiTinh) {
  if (!gioiTinh) return null;
  const g = String(gioiTinh).trim().toUpperCase();
  if (g === 'DUC' || g === 'ĐỰC') return 'Đực';
  if (g === 'CAI' || g === 'CÁI') return 'Cái';
  return gioiTinh;
}

function formatDateVN(dateStr) {
  if (!dateStr) return 'Đang cập nhật';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr).slice(0, 10);
    return d.toLocaleDateString('vi-VN');
  } catch {
    return String(dateStr).slice(0, 10);
  }
}

export function AboutPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ dangChamSoc: 0, daCoMaiAm: 0, dangTimChu: 0 });
  const [treatingPets, setTreatingPets] = useState([]);
  const [waitingExamPets, setWaitingExamPets] = useState([]);
  const [adoptedPets, setAdoptedPets] = useState([]);

  const [rescueFilter, setRescueFilter] = useState('ALL'); // ALL | DANG_DIEU_TRI | CHO_KHAM
  const [showAllRescue, setShowAllRescue] = useState(false);
  const [showAllAdopted, setShowAllAdopted] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);

  const loadAboutCases = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [statsRes, treatingRes, examRes, reExamRes, adoptedRes] = await Promise.allSettled([
        apiClient.getPetPublicStats(),
        apiClient.getPetsByStatus('DANG_DIEU_TRI'),
        apiClient.getPetsByStatus('CHO_KHAM'),
        apiClient.getPetsByStatus('CHO_KHAM_LAI'),
        apiClient.getPetsByStatus('DA_DUOC_NHAN_NUOI')
      ]);

      const treating =
        treatingRes.status === 'fulfilled' && treatingRes.value?.success && Array.isArray(treatingRes.value.data)
          ? treatingRes.value.data
          : [];
      const waitingExamInitial =
        examRes.status === 'fulfilled' && examRes.value?.success && Array.isArray(examRes.value.data)
          ? examRes.value.data
          : [];
      const waitingReExam =
        reExamRes.status === 'fulfilled' && reExamRes.value?.success && Array.isArray(reExamRes.value.data)
          ? reExamRes.value.data
          : [];
      const waitingExam = [...waitingExamInitial, ...waitingReExam];
      const adopted =
        adoptedRes.status === 'fulfilled' && adoptedRes.value?.success && Array.isArray(adoptedRes.value.data)
          ? adoptedRes.value.data
          : [];

      setTreatingPets(treating);
      setWaitingExamPets(waitingExam);
      setAdoptedPets(adopted);

      if (statsRes.status === 'fulfilled' && statsRes.value?.success && statsRes.value.data) {
        setStats(statsRes.value.data);
      } else {
        setStats({
          dangChamSoc: treating.length + waitingExam.length,
          daCoMaiAm: adopted.length,
          dangTimChu: 0
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAboutCases({ silent: false });
  }, [loadAboutCases]);

  useRealtimeSync(['pets', 'posts', 'handovers', 'adoptions', 'medical', 'reports'], () => {
    loadAboutCases({ silent: true });
  });

  useEffect(() => {
    if (!selectedCase) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedCase(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCase]);

  const allRescuingPets = useMemo(
    () => [...treatingPets, ...waitingExamPets],
    [treatingPets, waitingExamPets]
  );

  const filteredRescuingPets = useMemo(() => {
    if (rescueFilter === 'DANG_DIEU_TRI') return treatingPets;
    if (rescueFilter === 'CHO_KHAM') return waitingExamPets;
    return allRescuingPets;
  }, [rescueFilter, treatingPets, waitingExamPets, allRescuingPets]);

  const visibleRescuingPets = showAllRescue ? filteredRescuingPets : filteredRescuingPets.slice(0, 6);
  const visibleAdoptedPets = showAllAdopted ? adoptedPets : adoptedPets.slice(0, 6);

  return (
    <div className="public-info-page">
      {/* 1. HERO BANNER */}
      <header
        className="shelter-page-banner"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1800&q=85)'
        }}
      >
        <div className="shelter-page-banner-overlay" />
        <div className="shelter-page-banner-inner">
          <div className="shelter-page-banner-copy">
            <span className="shelter-hero-eyebrow">Về trung tâm cứu trợ PetUp Đà Nẵng</span>
            <h1>Một mái nhà an toàn cho những người bạn bốn chân</h1>
            <p>
              PetUp là trung tâm cứu trợ chó mèo phi lợi nhuận tại Đà Nẵng, kết hợp điều trị y tế chuyên sâu,
              nhận nuôi có trách nhiệm và cửa hàng gây quỹ 100% lợi nhuận dành cho các bé cứu hộ.
            </p>
            <div className="about-hero-actions">
              <button
                type="button"
                className="about-btn-primary"
                onClick={() => navigate('/nhan-nuoi')}
              >
                <PawPrint size={16} /> Xem các bé đang tìm chủ
              </button>
              <button
                type="button"
                className="about-btn-outline"
                onClick={() => navigate('/quyen-gop')}
              >
                <Heart size={16} /> Chung tay quyên góp
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 2. THANH THỐNG KÊ THỰC TẾ TỪ HỆ THỐNG */}
      <div className="about-page-shell">
        <div className="about-impact-strip">
          <div className="about-impact-card">
            <div className="about-impact-icon is-coral">
              <Stethoscope size={22} />
            </div>
            <div>
              <strong>{stats.dangChamSoc ?? allRescuingPets.length}</strong>
              <span>Bé đang cứu trợ &amp; điều trị</span>
            </div>
          </div>

          <div className="about-impact-card">
            <div className="about-impact-icon is-teal">
              <Home size={22} />
            </div>
            <div>
              <strong>{stats.daCoMaiAm ?? adoptedPets.length}</strong>
              <span>Bé đã tìm thấy mái ấm</span>
            </div>
          </div>

          <div className="about-impact-card">
            <div className="about-impact-icon is-navy">
              <PawPrint size={22} />
            </div>
            <div>
              <strong>{stats.dangTimChu ?? 0}</strong>
              <span>Bé sẵn sàng chờ nhận nuôi</span>
            </div>
          </div>

          <div className="about-impact-card">
            <div className="about-impact-icon is-amber">
              <ShieldCheck size={22} />
            </div>
            <div>
              <strong>90 ngày</strong>
              <span>Đồng hành theo dõi sau bàn giao</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CÂU CHUYỆN & GIÁ TRỊ CỐT LÕI */}
      <section className="about-section">
        <div className="about-page-shell about-story-grid">
          <div className="about-story-copy">
            <span className="about-eyebrow">
              <Sparkles size={14} /> Câu chuyện của PetUp
            </span>
            <h2>Hành trình chữa lành và viết tiếp tương lai cho các bé bị bỏ rơi</h2>
            <p>
              Thành lập tại TP. Đà Nẵng, <strong>PetUp</strong> ra đời từ mong muốn không còn bé chó mèo nào
              bị bỏ mặc ngoài đường phố khi gặp tai nạn, bệnh tật hay thiếu nơi nương tựa. Mỗi trường hợp tiếp nhận
              đều được ghi nhận minh bạch bằng hồ sơ y tế, lịch tiêm phòng và theo dõi cân nặng từng giai đoạn.
            </p>
            <p>
              Để duy trì hoạt động cứu hộ bền vững, PetUp vận hành mô hình kết hợp giữa đóng góp của cộng đồng
              và <strong>PetUp Shop</strong> — nơi 100% lợi nhuận từ thức ăn, phụ kiện và sản phẩm chăm sóc thú cưng
              được tái đầu tư trực tiếp vào chi phí thú y, thuốc men và bữa ăn hằng ngày tại trạm.
            </p>

            <div className="about-story-highlights">
              <div>
                <CheckCircle2 size={16} />
                <span>Trạm cứu trợ hoạt động tại 48 Cao Thắng, Hải Châu, Đà Nẵng</span>
              </div>
              <div>
                <CheckCircle2 size={16} />
                <span>Bác sĩ thú y trực tiếp thăm khám &amp; tiêm phòng</span>
              </div>
              <div>
                <CheckCircle2 size={16} />
                <span>Xét duyệt nhận nuôi kỹ lưỡng qua phiếu khảo sát</span>
              </div>
              <div>
                <CheckCircle2 size={16} />
                <span>Theo dõi 3 kỳ (30, 60, 90 ngày) sau khi đón bé</span>
              </div>
            </div>
          </div>

          <div className="about-pillars-grid">
            <div className="about-pillar-card">
              <div className="about-pillar-icon"><HeartHandshake size={20} /></div>
              <h3>Cứu trợ nhân đạo 24/7</h3>
              <p>Phản hồi nhanh các ca chó mèo bị thương, suy kiệt hoặc bị bỏ rơi tại Đà Nẵng và khu vực lân cận.</p>
            </div>
            <div className="about-pillar-card">
              <div className="about-pillar-icon"><Stethoscope size={20} /></div>
              <h3>Phục hồi chuẩn thú y</h3>
              <p>Khám lâm sàng, điều trị chuyên sâu, tẩy giun và tiêm vắc xin đầy đủ trước khi đăng tìm chủ mới.</p>
            </div>
            <div className="about-pillar-card">
              <div className="about-pillar-icon"><ShieldCheck size={20} /></div>
              <h3>Nhận nuôi trách nhiệm</h3>
              <p>Kết nối bé với gia đình thực sự phù hợp, ký cam kết chăm sóc lâu dài và đồng hành hậu bàn giao.</p>
            </div>
            <div className="about-pillar-card">
              <div className="about-pillar-icon"><ShoppingBag size={20} /></div>
              <h3>Gây quỹ minh bạch</h3>
              <p>Mọi khoản quyên góp và doanh thu cửa hàng đều phục vụ trực tiếp cho việc nuôi dưỡng các bé tại trạm.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CÁC TRƯỜNG HỢP TRUNG TÂM ĐANG CỨU TRỢ & ĐIỀU TRỊ (DỮ LIỆU THẬT TỪ DB) */}
      <section className="about-section about-section--white" id="dang-cuu-tro">
        <div className="about-page-shell">
          <div className="about-section-head">
            <div>
              <span className="about-eyebrow is-coral">
                <Stethoscope size={14} /> Nhật ký cứu trợ trực tiếp
              </span>
              <h2>Những trường hợp PetUp đang cứu trợ &amp; chăm sóc y tế</h2>
              <p>
                Các bé dưới đây vừa được đội ngũ tiếp nhận và đang trong quá trình khám sức khỏe, điều trị phục hồi
                tại trung tâm trước khi đủ điều kiện mở nhận nuôi.
              </p>
            </div>

            {allRescuingPets.length > 0 && (
              <div className="about-filter-pills">
                <button
                  type="button"
                  className={`about-filter-pill ${rescueFilter === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => { setRescueFilter('ALL'); setShowAllRescue(false); }}
                >
                  Tất cả ({allRescuingPets.length})
                </button>
                <button
                  type="button"
                  className={`about-filter-pill ${rescueFilter === 'DANG_DIEU_TRI' ? 'is-active' : ''}`}
                  onClick={() => { setRescueFilter('DANG_DIEU_TRI'); setShowAllRescue(false); }}
                >
                  Đang điều trị ({treatingPets.length})
                </button>
                <button
                  type="button"
                  className={`about-filter-pill ${rescueFilter === 'CHO_KHAM' ? 'is-active' : ''}`}
                  onClick={() => { setRescueFilter('CHO_KHAM'); setShowAllRescue(false); }}
                >
                  Chờ khám ({waitingExamPets.length})
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="about-empty-box">
              <Loader2 size={24} className="animate-spin mx-auto mb-2 text-[#53c9bb]" />
              Đang tải danh sách các trường hợp đang cứu trợ...
            </div>
          ) : visibleRescuingPets.length === 0 ? (
            <div className="about-empty-box">
              Hiện tại không có bé nào trong mục lọc này. Mọi bé đã hồi phục khỏe mạnh và sẵn sàng tại trang{' '}
              <button
                type="button"
                onClick={() => navigate('/nhan-nuoi')}
                style={{ color: '#2ea799', fontWeight: 700, background: 'none', border: 0, cursor: 'pointer' }}
              >
                Nhận nuôi
              </button>.
            </div>
          ) : (
            <>
              <div className="about-cases-grid">
                {visibleRescuingPets.map((pet) => {
                  const isTreating = pet.trangThai === 'DANG_DIEU_TRI';
                  const gender = formatGender(pet.gioiTinh);
                  const age = formatAgeGroup(pet.nhomTuoi);

                  return (
                    <article
                      key={pet.id}
                      className="about-case-card"
                      onClick={() => setSelectedCase({ pet, type: 'RESCUING' })}
                    >
                      <div className="about-case-media">
                        <img
                          src={getPrimaryPetImage(pet.hinhAnh)}
                          alt={pet.tenThuCung}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_PET_IMG;
                          }}
                        />
                        <span className={`about-case-badge ${isTreating ? 'is-treating' : 'is-waiting-exam'}`}>
                          <Stethoscope size={12} />
                          {isTreating ? 'Đang điều trị y tế' : 'Mới tiếp nhận · Chờ khám'}
                        </span>
                        {pet.loai && <span className="about-case-species">{pet.loai}</span>}
                      </div>

                      <div className="about-case-body">
                        <div className="about-case-head">
                          <h3>Bé {pet.tenThuCung}</h3>
                        </div>

                        <div className="about-case-meta-tags">
                          {gender && <span className="about-case-tag">{gender}</span>}
                          {age && <span className="about-case-tag">{age}</span>}
                          {pet.canNang != null && <span className="about-case-tag">{pet.canNang} kg</span>}
                        </div>

                        <p className="about-case-desc">
                          {pet.moTa ||
                            'Bé vừa được trung tâm tiếp nhận cứu hộ và đang được bác sĩ thú y theo dõi, chăm sóc phục hồi sức khỏe.'}
                        </p>

                        <div className="about-case-footer">
                          <span className="about-case-loc" title={pet.diaChiCuuHo || 'Đà Nẵng'}>
                            <MapPin size={13} />
                            <span>{pet.diaChiCuuHo || 'TP. Đà Nẵng'}</span>
                          </span>
                          <span className="about-case-link">
                            Xem câu chuyện <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredRescuingPets.length > 6 && (
                <div className="about-show-more">
                  <button
                    type="button"
                    className="about-btn-outline-dark"
                    onClick={() => setShowAllRescue((prev) => !prev)}
                  >
                    {showAllRescue
                      ? 'Thu gọn danh sách'
                      : `Xem thêm ${filteredRescuingPets.length - 6} bé đang cứu trợ`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 5. CÁC TRƯỜNG HỢP ĐÃ ĐƯỢC NHẬN NUÔI THÀNH CÔNG (DỮ LIỆU THẬT TỪ DB) */}
      <section className="about-section" id="da-nhan-nuoi">
        <div className="about-page-shell">
          <div className="about-section-head">
            <div>
              <span className="about-eyebrow">
                <Home size={14} /> Hành trình có mái ấm mới
              </span>
              <h2>Những bé đã được nhận nuôi thành công</h2>
              <p>
                Niềm hạnh phúc lớn nhất của đội ngũ PetUp là nhìn thấy các bé từng chịu nhiều tổn thương nay đã khỏe mạnh,
                tìm được gia đình yêu thương và bắt đầu một cuộc sống mới trọn vẹn.
              </p>
            </div>
            <button
              type="button"
              className="about-btn-outline-dark"
              onClick={() => navigate('/nhan-nuoi')}
            >
              Đón một bé về nhà <ArrowRight size={14} />
            </button>
          </div>

          {loading ? (
            <div className="about-empty-box">
              <Loader2 size={24} className="animate-spin mx-auto mb-2 text-[#53c9bb]" />
              Đang tải danh sách các bé đã có mái ấm...
            </div>
          ) : visibleAdoptedPets.length === 0 ? (
            <div className="about-empty-box">
              Các bé đầu tiên đang chờ những gia đình giàu tình thương tại trang{' '}
              <button
                type="button"
                onClick={() => navigate('/nhan-nuoi')}
                style={{ color: '#2ea799', fontWeight: 700, background: 'none', border: 0, cursor: 'pointer' }}
              >
                Nhận nuôi thú cưng
              </button>.
            </div>
          ) : (
            <>
              <div className="about-cases-grid">
                {visibleAdoptedPets.map((pet) => {
                  const gender = formatGender(pet.gioiTinh);
                  const age = formatAgeGroup(pet.nhomTuoi);

                  return (
                    <article
                      key={pet.id}
                      className="about-case-card"
                      onClick={() => setSelectedCase({ pet, type: 'ADOPTED' })}
                    >
                      <div className="about-case-media">
                        <img
                          src={getPrimaryPetImage(pet.hinhAnh)}
                          alt={pet.tenThuCung}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_PET_IMG;
                          }}
                        />
                        <span className="about-case-badge is-adopted">
                          <CheckCircle2 size={12} /> Đã có mái ấm
                        </span>
                        {pet.loai && <span className="about-case-species">{pet.loai}</span>}
                      </div>

                      <div className="about-case-body">
                        <div className="about-case-head">
                          <h3>Bé {pet.tenThuCung}</h3>
                        </div>

                        <div className="about-case-meta-tags">
                          {gender && <span className="about-case-tag">{gender}</span>}
                          {age && <span className="about-case-tag">{age}</span>}
                          {pet.canNang != null && <span className="about-case-tag">{pet.canNang} kg</span>}
                        </div>

                        <p className="about-case-desc">
                          {pet.moTa ||
                            'Bé đã hoàn tất điều trị, tìm thấy gia đình yêu thương và đang được trung tâm đồng hành theo dõi sức khỏe sau bàn giao.'}
                        </p>

                        <div className="about-case-footer">
                          <span className="about-case-loc">
                            <Calendar size={13} />
                            <span>Tiếp nhận: {formatDateVN(pet.ngayTiepNhan)}</span>
                          </span>
                          <span className="about-case-link">
                            Xem hành trình <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {adoptedPets.length > 6 && (
                <div className="about-show-more">
                  <button
                    type="button"
                    className="about-btn-outline-dark"
                    onClick={() => setShowAllAdopted((prev) => !prev)}
                  >
                    {showAllAdopted
                      ? 'Thu gọn danh sách'
                      : `Xem thêm ${adoptedPets.length - 6} bé đã có mái ấm`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 6. QUY TRÌNH 4 BƯỚC CHĂM SÓC & BÀN GIAO */}
      <section className="about-section about-section--white">
        <div className="about-page-shell">
          <div className="about-section-head about-section-head--center">
            <span className="about-eyebrow">Quy trình minh bạch</span>
            <h2>4 bước đồng hành cùng mỗi sinh mệnh tại PetUp</h2>
            <p>
              Từ khoảnh khắc đón bé ngoài đường phố đến khi bé hòa nhập trọn vẹn trong gia đình mới,
              mọi bước đều được ghi nhận đầy đủ trên hệ thống.
            </p>
          </div>

          <div className="about-process-grid">
            {[
              {
                step: '01',
                title: 'Tiếp nhận & sơ cứu',
                desc: 'Đón bé từ hiện trường, kiểm tra vết thương ban đầu và tạo hồ sơ tiếp nhận riêng.'
              },
              {
                step: '02',
                title: 'Điều trị & tiêm phòng',
                desc: 'Bác sĩ thú y thăm khám, điều trị bệnh lý, tẩy giun và hoàn tất các mũi vắc xin cần thiết.'
              },
              {
                step: '03',
                title: 'Tìm gia đình phù hợp',
                desc: 'Đăng tải hồ sơ công khai, xét duyệt khảo sát và hẹn lịch làm quen trực tiếp tại trung tâm.'
              },
              {
                step: '04',
                title: 'Theo dõi 90 ngày đầu',
                desc: 'Gia đình gửi 3 kỳ báo cáo (30, 60, 90 ngày) kèm hình ảnh để trung tâm hỗ trợ kịp thời.'
              }
            ].map((item) => (
              <div className="about-process-card" key={item.step}>
                <span className="about-process-step">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. KÊU GỌI HÀNH ĐỘNG CUỐI TRANG */}
      <div className="about-page-shell">
        <div className="about-cta-band">
          <div className="about-cta-copy">
            <h2>Cùng PetUp mang đến cơ hội sống thứ hai cho các bé</h2>
            <p>
              Dù bạn chọn nhận nuôi một người bạn bốn chân, ủng hộ chi phí điều trị hay mua sắm tại PetUp Shop,
              mỗi hành động nhỏ đều góp phần tạo nên kỳ tích cho các bé cứu hộ.
            </p>
          </div>
          <div className="about-cta-actions">
            <button
              type="button"
              className="about-btn-coral"
              onClick={() => navigate('/quyen-gop')}
            >
              <Heart size={15} /> Quyên góp ngay
            </button>
            <button
              type="button"
              className="about-btn-primary"
              onClick={() => navigate('/cua-hang')}
            >
              <ShoppingBag size={15} /> PetUp Shop
            </button>
          </div>
        </div>
      </div>

      {/* MODAL XEM CHI TIẾT TRƯỜNG HỢP CỨU TRỢ / ĐÃ NHẬN NUÔI */}
      {selectedCase && (
        <div
          className="about-modal-backdrop"
          onClick={() => setSelectedCase(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="about-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="about-modal-close"
              onClick={() => setSelectedCase(null)}
              aria-label="Đóng chi tiết"
            >
              <X size={18} />
            </button>
            <div className="about-modal-media">
              <img
                src={getPrimaryPetImage(selectedCase.pet.hinhAnh)}
                alt={selectedCase.pet.tenThuCung}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_PET_IMG;
                }}
              />
              <span
                className={`about-case-badge ${selectedCase.type === 'ADOPTED'
                  ? 'is-adopted'
                  : selectedCase.pet.trangThai === 'DANG_DIEU_TRI'
                    ? 'is-treating'
                    : 'is-waiting-exam'
                  }`}
              >
                {selectedCase.type === 'ADOPTED'
                  ? 'Đã được nhận nuôi'
                  : selectedCase.pet.trangThai === 'DANG_DIEU_TRI'
                    ? 'Đang điều trị y tế'
                    : 'Mới tiếp nhận · Chờ khám'}
              </span>
            </div>
            <div className="about-modal-body">
              <h3>Bé {selectedCase.pet.tenThuCung}</h3>
              <div className="about-modal-facts">
                <div>Loài: <strong>{selectedCase.pet.loai || 'Thú cưng'}</strong></div>
                <div>Giới tính: <strong>{formatGender(selectedCase.pet.gioiTinh) || 'Chưa rõ'}</strong></div>
                <div>Độ tuổi: <strong>{formatAgeGroup(selectedCase.pet.nhomTuoi) || 'Đang cập nhật'}</strong></div>
                <div>Cân nặng: <strong>{selectedCase.pet.canNang != null ? `${selectedCase.pet.canNang} kg` : 'Đang cập nhật'}</strong></div>
                <div>Địa điểm cứu hộ: <strong>{selectedCase.pet.diaChiCuuHo || 'TP. Đà Nẵng'}</strong></div>
                <div>Ngày tiếp nhận: <strong>{formatDateVN(selectedCase.pet.ngayTiepNhan)}</strong></div>
              </div>
              <p className="about-modal-story">
                {selectedCase.pet.moTa ||
                  (selectedCase.type === 'ADOPTED'
                    ? 'Bé đã hồi phục hoàn toàn tại trung tâm và tìm thấy một mái ấm yêu thương lâu dài. Cảm ơn gia đình nhận nuôi đã đồng hành cùng PetUp!'
                    : 'Bé hiện đang được đội ngũ y tế PetUp chăm sóc và theo dõi sát sao mỗi ngày. Mọi sự đóng góp của bạn đều giúp bé sớm khỏe mạnh để sẵn sàng tìm chủ mới.')}
              </p>
              <div className="about-modal-actions">
                <button
                  type="button"
                  className="about-btn-outline-dark"
                  onClick={() => setSelectedCase(null)}
                >
                  Đóng
                </button>
                {selectedCase.type === 'RESCUING' ? (
                  <button
                    type="button"
                    className="about-btn-coral"
                    onClick={() => {
                      setSelectedCase(null);
                      navigate('/quyen-gop');
                    }}
                  >
                    <Heart size={15} /> Ủng hộ chi phí điều trị
                  </button>
                ) : (
                  <button
                    type="button"
                    className="about-btn-primary"
                    onClick={() => {
                      setSelectedCase(null);
                      navigate('/nhan-nuoi');
                    }}
                  >
                    <PawPrint size={15} /> Xem các bé đang chờ nhận nuôi
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ContactPage({ currentUser, showToast }) {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    hoTen: currentUser?.hoTen || '',
    email: currentUser?.email || '',
    soDienThoai: currentUser?.soDienThoai || '',
    noiDung: ''
  });

  useEffect(() => {
    if (!currentUser) return;
    setForm((prev) => ({
      ...prev,
      hoTen: prev.hoTen || currentUser.hoTen || '',
      email: prev.email || currentUser.email || '',
      soDienThoai: prev.soDienThoai || currentUser.soDienThoai || ''
    }));
  }, [currentUser?.id, currentUser?.hoTen, currentUser?.email, currentUser?.soDienThoai]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.hoTen.trim()) {
      showToast?.('Vui lòng nhập họ và tên', 'warning');
      return;
    }
    const emailErr = validateEmail(form.email, { required: true });
    if (emailErr) {
      showToast?.(emailErr, 'warning');
      return;
    }
    const phoneErr = validatePhone(form.soDienThoai, { required: false });
    if (phoneErr) {
      showToast?.(phoneErr, 'warning');
      return;
    }
    if (!form.noiDung.trim()) {
      showToast?.('Vui lòng nhập nội dung cần liên hệ', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.submitContactMessage({
        hoTen: form.hoTen.trim(),
        email: form.email.trim(),
        soDienThoai: form.soDienThoai.trim() || null,
        noiDung: form.noiDung.trim()
      });
      if (res.success) {
        setSent(true);
        setForm({
          hoTen: currentUser?.hoTen || '',
          email: currentUser?.email || '',
          soDienThoai: currentUser?.soDienThoai || '',
          noiDung: ''
        });
        showToast?.(res.message || 'Đã gửi liên hệ đến PetUp', 'success');
      } else {
        showToast?.(res.message || 'Không thể gửi lời nhắn, vui lòng thử lại', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="public-info-page" style={{ background: '#f8f9fa' }}>
      <header
        className="shelter-page-banner"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1800&q=85)'
        }}
      >
        <div className="shelter-page-banner-overlay" />
        <div className="shelter-page-banner-inner">
          <div className="shelter-page-banner-copy">
            <span className="shelter-hero-eyebrow">Liên hệ PetUp</span>
            <h1>Chúng mình luôn sẵn sàng lắng nghe</h1>
            <p>Liên hệ để được tư vấn nhận nuôi, báo tin cứu trợ hoặc đồng hành tình nguyện cùng PetUp.</p>
          </div>
        </div>
      </header>
      <div className="public-info-shell contact-grid">
        <div className="contact-card">
          <h2>Thông tin trung tâm</h2>
          <p><MapPin /> <span>48 Cao Thắng, Hải Châu, Đà Nẵng</span></p>
          <p>
            <Phone />
            <a href="tel:07630137553" className="hover:underline text-inherit">
              07630137553 (24/7)
            </a>
          </p>
          <p>
            <Mail />
            <a href="mailto:nguyenvanhai.pg1610@gmail.com" className="hover:underline text-inherit">
              nguyenvanhai.pg1610@gmail.com
            </a>
          </p>
          <div className="contact-map">
            <iframe
              title="Bản đồ Trung tâm PetUp - 48 Cao Thắng, Hải Châu, Đà Nẵng"
              src="https://www.google.com/maps?q=48+Cao+Th%E1%BA%AFng,+H%E1%BA%A3i+Ch%C3%A2u,+%C4%90%C3%A0+N%E1%BA%B5ng&z=16&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
          <a
            href="https://www.google.com/maps/search/?api=1&query=48+Cao+Th%E1%BA%AFng,+H%E1%BA%A3i+Ch%C3%A2u,+%C4%90%C3%A0+N%E1%BA%B5ng"
            target="_blank"
            rel="noopener noreferrer"
            className="contact-map-link"
          >
            <MapPin size={15} />
            <span>Mở chỉ đường trên Google Maps</span>
            <ArrowRight size={14} />
          </a>
        </div>
        <form className="contact-form" onSubmit={handleSubmit}>
          <h2>Gửi lời nhắn</h2>
          {sent && <div className="contact-success">Cảm ơn bạn, PetUp sẽ phản hồi sớm.</div>}
          <input
            className="form-control"
            placeholder="Họ và tên *"
            value={form.hoTen}
            onChange={(e) => setForm({ ...form, hoTen: e.target.value })}
            required
          />
          <input
            className="form-control"
            type="email"
            placeholder="Email *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            className="form-control"
            placeholder="Số điện thoại"
            value={form.soDienThoai}
            onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })}
          />
          <textarea
            className="form-control"
            rows="5"
            placeholder="Nội dung bạn muốn chia sẻ..."
            value={form.noiDung}
            onChange={(e) => setForm({ ...form, noiDung: e.target.value })}
            required
          />
          <button className="shelter-btn shelter-btn--gold" type="submit" disabled={submitting}>
            {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {submitting ? 'Đang gửi...' : 'Gửi liên hệ'}
          </button>
        </form>
      </div>
    </div>
  );
}
