import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw, Search, X } from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { formatNhomTuoi } from '../../utils/hoTroThuCung';
import AdoptionGuideSection from '../../components/rescue/MucHuongDanNhanNuoi';
import TheThuCung from '../../components/rescue/TheThuCung';
import './trang-nhan-nuoi.css';

export default function TrangNhanNuoi({
  currentUser,
  onOpenAuth,
  showToast
}) {
  const navigate = useNavigate();
  const [speciesList, setSpeciesList] = useState([]);
  const [nhomTuoiOptions, setNhomTuoiOptions] = useState([]);
  const [postDateByPetId, setPostDateByPetId] = useState({});
  const [postCoverByPetId, setPostCoverByPetId] = useState({});

  const [loai, setLoai] = useState('ALL');
  const [gioiTinh, setGioiTinh] = useState('ALL');
  const [nhomTuoi, setNhomTuoi] = useState('ALL');
  const [tuKhoa, setTuKhoa] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const [pageData, setPageData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [loadingPets, setLoadingPets] = useState(true);
  const [petsError, setPetsError] = useState('');

  const loadOptions = useCallback(async () => {
    const [spRes, ageRes, postRes] = await Promise.all([
      apiClient.getDistinctPetSpecies(),
      apiClient.getTuyChon('nhom-tuoi'),
      apiClient.getBaiDang()
    ]);
    if (spRes.success && Array.isArray(spRes.data)) {
      setSpeciesList(spRes.data);
    }
    if (ageRes.success && Array.isArray(ageRes.data)) {
      setNhomTuoiOptions(ageRes.data);
    }
    if (postRes.success && Array.isArray(postRes.data)) {
      const dateMap = {};
      const coverMap = {};
      for (const post of postRes.data) {
        const key = String(post.thuCungId || '');
        if (!key) continue;
        const isVisible = post.trangThai !== false;
        if (post.ngayDang && (!dateMap[key] || isVisible)) {
          dateMap[key] = post.ngayDang;
        }
        const cover = post.hinhAnh || (Array.isArray(post.hinhAnhs) ? post.hinhAnhs[0] : '');
        if (cover && (!coverMap[key] || isVisible)) {
          coverMap[key] = cover;
        }
      }
      setPostDateByPetId(dateMap);
      setPostCoverByPetId(coverMap);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const fetchAdoptionPets = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingPets(true);
      setPetsError('');
    }
    const params = {
      page: currentPage - 1,
      size: pageSize,
      loai: loai !== 'ALL' ? loai : undefined,
      gioiTinh: gioiTinh !== 'ALL' ? gioiTinh : undefined,
      nhomTuoi: nhomTuoi !== 'ALL' ? nhomTuoi : undefined,
      keyword: tuKhoa.trim() || undefined,
      sortBy: 'ngayTao',
      sortDirection: 'DESC'
    };
    const res = await apiClient.getAdoptionPets(params);
    if (res.success && res.data) {
      setPageData(res.data);
      setPetsError('');
    } else if (!silent) {
      setPetsError(res.message || 'Không thể tải danh sách thú cưng.');
    }
    if (!silent) {
      setLoadingPets(false);
    }
  }, [currentPage, pageSize, loai, gioiTinh, nhomTuoi, tuKhoa]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAdoptionPets({ silent: false });
    }, tuKhoa ? 350 : 0);
    return () => clearTimeout(timer);
  }, [fetchAdoptionPets, tuKhoa]);

  useRealtimeSync(['pets', 'posts', 'adoptions', 'handovers', 'medical', 'reports'], () => {
    loadOptions();
    fetchAdoptionPets({ silent: true });
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [loai, gioiTinh, nhomTuoi, tuKhoa]);

  const hasActiveFilters =
    loai !== 'ALL' || gioiTinh !== 'ALL' || nhomTuoi !== 'ALL' || tuKhoa.trim() !== '';

  const handleResetFilters = () => {
    setLoai('ALL');
    setGioiTinh('ALL');
    setNhomTuoi('ALL');
    setTuKhoa('');
    setCurrentPage(1);
  };

  const petList = pageData.content || [];
  const totalPages = Math.max(1, pageData.totalPages || 0);

  const getAgeLabel = (code) => {
    const opt = nhomTuoiOptions.find(o => o.code === code || o.value === code);
    return opt ? opt.label : formatNhomTuoi(code);
  };

  const handleOpenDetail = (pet) => {
    navigate(`/nhan-nuoi/${pet.id}`);
  };

  const handleOpenApply = (e, pet) => {
    e?.stopPropagation();
    if (!currentUser) {
      showToast?.('Vui lòng đăng nhập trước khi gửi hồ sơ nhận nuôi', 'info');
      onOpenAuth?.('login');
      return;
    }
    navigate(`/nhan-nuoi/${pet.id}/dang-ky`);
  };

  return (
    <div className="adopt-v2">
      <header
        className="shelter-page-banner"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=1800&q=85)'
        }}
      >
        <div className="shelter-page-banner-overlay" />
        <div className="shelter-page-banner-inner">
          <div className="shelter-page-banner-copy">
            <span className="shelter-hero-eyebrow">Nhận nuôi thú cưng</span>
            <h1>Tìm người bạn đồng hành</h1>
            <p>
              Các bé đều đã được kiểm tra sức khỏe, tiêm phòng đầy đủ và sẵn sàng về với gia đình mới.
            </p>
          </div>
          {!loadingPets && !petsError && (
            <div className="shelter-page-banner-meta">
              <strong>{pageData.totalElements}</strong> bé đang chờ mái ấm
            </div>
          )}
        </div>
      </header>

      <div className="adopt-v2-shell">
        <div className="adopt-v2-toolbar">
          <div className="adopt-v2-tabs" role="tablist" aria-label="Lọc theo loài">
            <button
              type="button"
              role="tab"
              aria-selected={loai === 'ALL'}
              className={`adopt-v2-tab ${loai === 'ALL' ? 'is-active' : ''}`}
              onClick={() => setLoai('ALL')}
            >
              Tất cả
            </button>
            {speciesList.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={loai === s}
                className={`adopt-v2-tab ${loai === s ? 'is-active' : ''}`}
                onClick={() => setLoai(s)}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="adopt-v2-controls">
            <div className="adopt-v2-search">
              <Search size={15} />
              <input
                type="text"
                placeholder="Tìm theo tên hoặc khu vực..."
                value={tuKhoa}
                onChange={e => setTuKhoa(e.target.value)}
              />
              {tuKhoa && (
                <button
                  type="button"
                  className="adopt-v2-clear"
                  onClick={() => setTuKhoa('')}
                  aria-label="Xóa từ khóa"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              className="adopt-v2-select"
              value={gioiTinh}
              onChange={e => setGioiTinh(e.target.value)}
              aria-label="Lọc theo giới tính"
            >
              <option value="ALL">Giới tính</option>
              <option value="Đực">Đực</option>
              <option value="Cái">Cái</option>
            </select>

            <select
              className="adopt-v2-select"
              value={nhomTuoi}
              onChange={e => setNhomTuoi(e.target.value)}
              aria-label="Lọc theo nhóm tuổi"
            >
              <option value="ALL">Nhóm tuổi</option>
              {nhomTuoiOptions.map(opt => (
                <option key={opt.code || opt.value} value={opt.code || opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="adopt-v2-reset"
                onClick={handleResetFilters}
              >
                <RotateCcw size={13} /> Xóa lọc
              </button>
            )}
          </div>
        </div>

        {loadingPets ? (
          <div className="adopt-v2-grid">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="adopt-v2-skeleton">
                <div className="adopt-v2-skeleton-img" />
                <div className="adopt-v2-skeleton-body">
                  <div className="adopt-v2-skeleton-line" style={{ width: '58%' }} />
                  <div className="adopt-v2-skeleton-line" style={{ width: '78%' }} />
                  <div className="adopt-v2-skeleton-line" style={{ width: '46%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : petsError ? (
          <div className="adopt-v2-empty">
            <h3>Không thể tải danh sách thú cưng</h3>
            <p>{petsError}</p>
            <button
              type="button"
              className="adopt-v2-empty-btn"
              onClick={() => setCurrentPage(1)}
            >
              Thử lại
            </button>
          </div>
        ) : petList.length === 0 ? (
          <div className="adopt-v2-empty">
            <h3>Chưa tìm thấy bé phù hợp</h3>
            <p>Hãy thử thay đổi tiêu chí lọc hoặc xóa từ khóa tìm kiếm.</p>
            {hasActiveFilters && (
              <button
                type="button"
                className="adopt-v2-empty-btn"
                onClick={handleResetFilters}
              >
                Xem tất cả các bé
              </button>
            )}
          </div>
        ) : (
          <div className="adopt-v2-grid">
            {petList.map((pet) => (
              <TheThuCung
                key={pet.id}
                pet={pet}
                imageUrl={postCoverByPetId[String(pet.id)] || pet.hinhAnh}
                publishedDate={postDateByPetId[String(pet.id)] || pet.ngayDangBai || pet.ngayTao || pet.ngayTiepNhan}
                ageLabel={getAgeLabel(pet.nhomTuoi)}
                onDetails={() => handleOpenDetail(pet)}
                onApply={(item, e) => handleOpenApply(e, item)}
              />
            ))}
          </div>
        )}

        {petList.length > 0 && totalPages > 1 && (
          <nav className="adopt-v2-pagination" aria-label="Phân trang danh sách thú cưng">
            <button
              type="button"
              className="adopt-v2-page-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
            >
              Trước
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(page => (
              <button
                type="button"
                key={page}
                className={`adopt-v2-page-btn ${page === currentPage ? 'is-active' : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              className="adopt-v2-page-btn"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
            >
              Sau
            </button>
          </nav>
        )}

        <AdoptionGuideSection />
      </div>
    </div>
  );
}
