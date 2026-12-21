import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, CheckCircle, Clock, Heart, MapPin, PawPrint, Scale, ShieldCheck, Syringe, UserRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PetCard from '../../components/rescue/TheThuCung';
import AdoptionGuideSection from '../../components/rescue/MucHuongDanNhanNuoi';
import { scrollPageToTop } from '../../components/common/ScrollToTop';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { formatNhomTuoi } from '../../utils/hoTroThuCung';

function getWaitingDays(dateValue) {
  if (!dateValue) return null;
  const datePart = String(dateValue).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return null;
  const startUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const todayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayStr);
  if (!todayMatch) return null;
  const todayUtc = Date.UTC(Number(todayMatch[1]), Number(todayMatch[2]) - 1, Number(todayMatch[3]));
  const diffDays = Math.floor((todayUtc - startUtc) / 86400000);
  return Math.max(1, diffDays);
}

function formatDateShortVN(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal).slice(0, 10);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export default function ChiTietThuCungNhanNuoi({ pets = [], posts = [], currentUser, onOpenAuth }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [existingApplication, setExistingApplication] = useState(null);
  const [fetchedPet, setFetchedPet] = useState(null);
  const [fetchedPosts, setFetchedPosts] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');

  const propPet = pets.find(item => String(item.id) === String(id));
  const propPost = posts.find(item => String(item.thuCungId) === String(id) && item.trangThai !== false);

  const pet = fetchedPet || propPet;
  const post = (fetchedPosts.length > 0
    ? fetchedPosts.find(item => String(item.thuCungId) === String(id) && item.trangThai !== false)
    : propPost);

  // Luôn cuộn lên đầu trang ngay khi mở trang hoặc đổi ID thú cưng
  useLayoutEffect(() => {
    scrollPageToTop();
  }, [id]);

  // Khi dữ liệu thú cưng/bài đăng tải xong (truy cập trực tiếp URL hoặc F5), đảm bảo vị trí cuộn ở đầu trang
  useEffect(() => {
    if (pet && post) {
      scrollPageToTop();
    }
  }, [id]);

  const fetchDetailData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingDetail(true);
    try {
      const [petRes, postRes, appRes] = await Promise.all([
        apiClient.getPet(id),
        apiClient.getBaiDang(),
        currentUser ? apiClient.getMyAdoptions() : Promise.resolve({ success: true, data: [] })
      ]);
      if (petRes?.success && petRes.data) {
        setFetchedPet(petRes.data);
      } else if (silent) {
        setFetchedPet(null);
      }
      if (postRes?.success && Array.isArray(postRes.data)) {
        setFetchedPosts(postRes.data);
      }
      if (currentUser && appRes?.success) {
        const myPetApps = (appRes.data || []).filter(item => String(item.thuCungId) === String(id));
        // Hồ sơ DA_HUY vẫn được phép tiếp tục đăng ký lại; chỉ chặn hồ sơ đang hoạt động hoặc TU_CHOI
        const blockingApp = myPetApps.find(item => item.trangThai !== 'DA_HUY') || null;
        setExistingApplication(blockingApp);
      } else if (!currentUser) {
        setExistingApplication(null);
      }
    } finally {
      if (!silent) {
        setLoadingDetail(false);
        scrollPageToTop();
      }
    }
  }, [id, currentUser?.id]);

  // Tải trực tiếp từ API khi truy cập URL hoặc đổi ID thú cưng
  useEffect(() => {
    fetchDetailData({ silent: Boolean(propPet && propPost) });
  }, [fetchDetailData]);

  // Đồng bộ thời gian thực khi quản lý cập nhật thông tin thú cưng, bài đăng hoặc duyệt đơn
  useRealtimeSync(['pets', 'posts', 'adoptions', 'handovers', 'medical', 'reports'], () => {
    fetchDetailData({ silent: true });
  });

  const orderedImages = [...new Set([
    post?.hinhAnh,
    ...(Array.isArray(post?.hinhAnhs) ? post.hinhAnhs : []),
    pet?.hinhAnh
  ].filter(Boolean))];
  const primaryImage = orderedImages[0] || '';

  useEffect(() => {
    setSelectedImage(primaryImage);
  }, [id, primaryImage]);

  if (loadingDetail && (!pet || !post)) {
    return (
      <div className="adoption-detail-page" style={{ minHeight: '80vh' }}>
        <div className="adoption-detail-shell">
          <div className="adoption-registration-state" style={{ minHeight: '60vh' }}>
            <PawPrint size={32} />
            <p>Đang tải thông tin chi tiết thú cưng...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!pet || !post) {
    return (
      <div className="adoption-not-found" style={{ minHeight: '70vh' }}>
        <h2>Không tìm thấy thú cưng</h2>
        <p>Bé có thể đã được nhận nuôi hoặc bài đăng không còn công khai.</p>
        <button onClick={() => navigate('/adoption')} className="adoption-primary-btn">Quay lại danh sách</button>
      </div>
    );
  }

  const images = orderedImages;
  const activeMainImage = (selectedImage && images.includes(selectedImage))
    ? selectedImage
    : (images[0] || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=85');
  const waitingStartDate = post.ngayDang || pet.ngayTiepNhan || pet.ngayTao;
  const waitingDays = getWaitingDays(waitingStartDate);
  const handleApply = () => {
    if (!currentUser) { onOpenAuth('login'); return; }
    navigate(`/nhan-nuoi/${pet.id}/dang-ky`);
  };
  const allPosts = posts.length > 0 ? posts : fetchedPosts;
  const similar = pets
    .filter(item => item.id !== pet.id && allPosts.some(itemPost => String(itemPost.thuCungId) === String(item.id) && itemPost.trangThai !== false))
    .slice(0, 3);

  return (
    <div className="adoption-detail-page">
      <div className="adoption-detail-shell">
        <button className="adoption-back-btn" onClick={() => navigate('/nhan-nuoi')}>
          <ArrowLeft size={17} /> Tất cả thú cưng
        </button>
        <div className="adoption-detail-grid">
          <div>
            <div className="adoption-gallery-main">
              <img
                id="pet-main-image"
                src={activeMainImage}
                alt={pet.tenThuCung}
              />
            </div>
            <div className="adoption-gallery-thumbs">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setSelectedImage(image)}
                  className={activeMainImage === image ? 'is-active' : ''}
                >
                  <img src={image} alt={`${pet.tenThuCung} ${index + 1}`} />
                </button>
              ))}
            </div>
          </div>
          <div className="adoption-detail-info">
            <span className="adoption-detail-status"><CheckCircle size={15} /> Đang chờ nhận nuôi</span>
            <h1>{pet.tenThuCung}</h1>
            <p className="adoption-detail-post-title">{post.tieuDe}</p>
            {waitingDays !== null && (
              <div
                className="adoption-waiting-banner"
                title={waitingStartDate ? `Chờ mái ấm từ ngày ${new Date(waitingStartDate).toLocaleDateString('vi-VN')}` : undefined}
              >
                <Clock size={16} />
                <span>
                  Ba mẹ ơi, con đã chờ được <strong>{waitingDays} ngày</strong> rồi
                </span>
              </div>
            )}
            <div className="adoption-fact-grid">
              <span><UserRound size={17} /><b>Loài</b>{pet.loai || 'Chưa rõ'}</span>
              <span><Heart size={17} /><b>Giới tính</b>{pet.gioiTinh || 'Chưa rõ'}</span>
              <span><CalendarDays size={17} /><b>Nhóm tuổi</b>{formatNhomTuoi(pet.nhomTuoi)}</span>
              <span><Scale size={17} /><b>Cân nặng</b>{pet.canNang ? `${pet.canNang} kg` : 'Chưa cập nhật'}</span>
            </div>
            <div className="adoption-health-box" style={{ alignItems: 'flex-start' }}>
              <ShieldCheck size={20} style={{ marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>
                  Sức khỏe và tiêm chủng
                  {Array.isArray(pet.danhSachTiemChung) && pet.danhSachTiemChung.length > 0
                    ? ` (${pet.danhSachTiemChung.length} mũi)`
                    : ''}
                </b>
                {Array.isArray(pet.danhSachTiemChung) && pet.danhSachTiemChung.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {pet.danhSachTiemChung.map((shot, idx) => (
                      <li
                        key={shot.id || `${shot.tenVacXin}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs border border-[#cdeee9]"
                      >
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#082b49]">
                          <Syringe size={13} className="text-[#2ba597] flex-shrink-0" />
                          <span>{shot.tenVacXin}</span>
                        </span>
                        {shot.ngayTiem && (
                          <span className="text-[11px] font-medium text-slate-500">
                            {formatDateShortVN(shot.ngayTiem)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Đã kiểm tra sức khỏe tại trung tâm. Hiện chưa ghi nhận mũi tiêm vắc xin.</p>
                )}
              </div>
            </div>
            {existingApplication ? (
              <div className="adoption-already-applied">
                <CheckCircle size={18} />
                <div>
                  <strong>
                    {existingApplication.trangThai === 'TU_CHOI'
                      ? 'Hồ sơ của bạn đã bị từ chối'
                      : 'Bạn đã đăng ký bé này'}
                  </strong>
                  <small>
                    Ngày đăng ký: {existingApplication.ngayGui ? new Date(existingApplication.ngayGui).toLocaleDateString('vi-VN') : 'Đã ghi nhận'} · Trạng thái: {
                      {
                        CHO_DUYET: 'Chờ duyệt',
                        DA_DUYET: 'Đã duyệt',
                        TU_CHOI: 'Từ chối',
                        DA_BAN_GIAO: 'Đã bàn giao',
                        DA_HUY: 'Đã hủy'
                      }[existingApplication.trangThai] || existingApplication.trangThai || 'Đang xử lý'
                    }
                  </small>
                </div>
                <button
                  onClick={() =>
                    navigate(
                      existingApplication.id
                        ? `/tai-khoan/don-nhan-nuoi/${existingApplication.id}`
                        : '/tai-khoan/don-nhan-nuoi'
                    )
                  }
                >
                  Xem đơn
                </button>
              </div>
            ) : (
              <button className="adoption-apply-btn" onClick={handleApply}>
                Đăng ký nhận nuôi <Heart size={18} fill="currentColor" />
              </button>
            )}
          </div>
        </div>
        <div className="adoption-detail-story">
          <span className="adoption-eyebrow">Câu chuyện của bé</span>
          <h2>Hành trình tìm một mái ấm</h2>
          <p>{post.noiDung || pet.moTa || 'Bé đang mong chờ một gia đình yêu thương và có trách nhiệm.'}</p>
          <div className="adoption-detail-extra">
            <span><MapPin size={16} /> Ngày tiếp nhận: {pet.ngayTiepNhan || 'Đang cập nhật'}</span>
            <span><Syringe size={16} /> Đủ điều kiện nhận nuôi</span>
          </div>
        </div>
        <AdoptionGuideSection compact />
        {similar.length > 0 && (
          <section className="adoption-similar">
            <h2>Các bé tương tự đang tìm chủ</h2>
            <div className="adoption-similar-grid">
              {similar.map(item => {
                const matchedPost = allPosts.find(
                  itemPost => String(itemPost.thuCungId) === String(item.id) && itemPost.trangThai !== false
                );
                return (
                  <PetCard
                    key={item.id}
                    pet={item}
                    imageUrl={matchedPost?.hinhAnh || matchedPost?.hinhAnhs?.[0] || item.hinhAnh}
                    publishedDate={matchedPost?.ngayDang}
                    onDetails={() => navigate(`/nhan-nuoi/${item.id}`)}
                    onApply={() => navigate(`/nhan-nuoi/${item.id}`)}
                  />
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
