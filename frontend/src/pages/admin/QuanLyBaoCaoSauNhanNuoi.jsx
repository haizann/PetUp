import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import {
  CalendarHeart,
  Star,
  Eye,
  CheckCircle2,
  Clock,
  Loader2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  PawPrint,
  User,
  Lock,
  ShieldCheck,
  ZoomIn,
  X
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  Modal,
  Pagination,
  EmptyState,
  StatusBadge,
  formatDateTime
} from '../../components/admin/shared/AdminShared';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80';

function formatReportHealth(status) {
  if (status === 'QUA_DOI') return 'Qua đời';
  if (status === 'KHOE_MANH') return 'Khỏe mạnh';
  if (status === 'ON_DINH') return 'Ổn định';
  if (status === 'CAN_THEO_DOI') return 'Cần theo dõi';
  return status || '—';
}

function getReportHealthBadgeCls(status) {
  if (status === 'QUA_DOI') return 'bg-rose-100 text-rose-800';
  if (status === 'CAN_THEO_DOI') return 'bg-amber-100 text-amber-800';
  if (status === 'ON_DINH') return 'bg-sky-50 text-sky-700';
  return 'bg-emerald-50 text-emerald-700';
}

function getReportHealthTextCls(status) {
  if (status === 'QUA_DOI') return 'text-rose-700';
  if (status === 'CAN_THEO_DOI') return 'text-amber-700';
  if (status === 'ON_DINH') return 'text-sky-700';
  return 'text-emerald-700';
}

function getReportImages(report) {
  if (!report) return [];
  if (Array.isArray(report.hinhAnhs) && report.hinhAnhs.length > 0) {
    return report.hinhAnhs.filter(Boolean);
  }
  return report.hinhAnh ? [report.hinhAnh] : [];
}

function formatDateOnlyVN(value) {
  if (!value) return '—';
  const str = String(value).slice(0, 10);
  const parts = str.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return str;
}

export default function QuanLyBaoCaoSauNhanNuoi() {
  const { evaluateReport, refreshData } = useAdminData();
  const { showToast } = useToast();

  const [allReports, setAllReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8; // Số thú cưng mỗi trang

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  // Map lưu trạng thái đóng/mở từng thú cưng theo hoSoNhanNuoiId (mặc định mở)
  const [expandedPets, setExpandedPets] = useState({});

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getBaoCao();
      if (res.success && Array.isArray(res.data)) {
        setAllReports(res.data);
      } else {
        setAllReports([]);
      }
    } catch (err) {
      console.error('Lỗi khi tải báo cáo chăm sóc:', err);
      setAllReports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const togglePetExpand = (groupKey) => {
    setExpandedPets((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey]
    }));
  };

  // Gom nhóm các kỳ báo cáo (Lần 1, 2, 3) theo từng thú cưng / hồ sơ nhận nuôi
  const petGroups = useMemo(() => {
    const map = new Map();
    for (const r of allReports) {
      const key = String(r.hoSoNhanNuoiId || r.thuCungId || r.id);
      if (!map.has(key)) {
        map.set(key, {
          key,
          hoSoNhanNuoiId: r.hoSoNhanNuoiId,
          thuCungId: r.thuCungId,
          tenThuCung: r.tenThuCung || 'Thú cưng',
          loaiThuCung: r.loaiThuCung || '',
          gioiTinhThuCung: r.gioiTinhThuCung || '',
          hinhAnhThuCung: r.hinhAnhThuCung || r.hinhAnh || FALLBACK_IMAGE,
          tenNguoiNhanNuoi: r.tenNguoiNhanNuoi || r.nguoiNhanNuoi || 'Người nhận nuôi',
          ngayBanGiaoThucTe: r.ngayBanGiaoThucTe || null,
          periods: []
        });
      }
      map.get(key).periods.push(r);
    }

    const groups = Array.from(map.values()).map((g) => {
      g.periods.sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));
      const submittedCount = g.periods.filter(
        (p) => Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP'
      ).length;
      const evaluatedCount = g.periods.filter((p) => {
        const latestEval = Array.isArray(p.danhGias) && p.danhGias.length > 0;
        return Boolean(p.daDanhGia || p.trangThaiXuLy === 'DA_DANH_GIA' || latestEval || p.soSaoDanhGia != null);
      }).length;
      const pendingEvalCount = g.periods.filter((p) => {
        const isSub = Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP';
        const latestEval = Array.isArray(p.danhGias) && p.danhGias.length > 0;
        const isEval = Boolean(p.daDanhGia || p.trangThaiXuLy === 'DA_DANH_GIA' || latestEval || p.soSaoDanhGia != null);
        return isSub && !isEval;
      }).length;
      const dueCount = g.periods.filter((p) => !p.daKhoa && p.trangThai === 'DEN_HAN').length;
      const overdueCount = g.periods.filter((p) => !p.daKhoa && p.trangThai === 'QUA_HAN').length;
      const pendingConfirmCount = g.periods.filter((p) => {
        const isSub = Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP';
        return isSub && !Boolean(p.daXacNhan || p.ngayXacNhan);
      }).length;
      const isDeceasedConfirmed = g.periods.some(
        (p) =>
          (Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP') &&
          p.tinhTrangSucKhoe === 'QUA_DOI' &&
          Boolean(p.daXacNhan || p.ngayXacNhan)
      );
      const isDeceasedPending = !isDeceasedConfirmed && g.periods.some(
        (p) =>
          (Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP') &&
          p.tinhTrangSucKhoe === 'QUA_DOI'
      );

      return {
        ...g,
        submittedCount,
        evaluatedCount,
        pendingEvalCount,
        pendingConfirmCount,
        dueCount: isDeceasedConfirmed ? 0 : dueCount,
        overdueCount: isDeceasedConfirmed ? 0 : overdueCount,
        isDeceased: isDeceasedConfirmed,
        isDeceasedPending
      };
    });

    // Lọc theo từ khóa và trạng thái
    const kw = searchTerm.trim().toLowerCase();
    return groups.filter((g) => {
      if (kw) {
        const matchPet = g.tenThuCung.toLowerCase().includes(kw);
        const matchUser = g.tenNguoiNhanNuoi.toLowerCase().includes(kw);
        const matchContent = g.periods.some(
          (p) =>
            (p.noiDungChamSoc || '').toLowerCase().includes(kw) ||
            (p.nguyenNhanMat || '').toLowerCase().includes(kw) ||
            formatReportHealth(p.tinhTrangSucKhoe).toLowerCase().includes(kw)
        );
        if (!matchPet && !matchUser && !matchContent) return false;
      }

      if (filterStatus === 'CHO_XAC_NHAN') {
        return g.pendingConfirmCount > 0;
      }

      if (filterStatus === 'CHO_PHAN_HOI') {
        return g.pendingEvalCount > 0;
      }
      if (filterStatus === 'DA_DANH_GIA') {
        return g.evaluatedCount > 0;
      }
      if (filterStatus === 'DA_NOP') {
        return g.submittedCount > 0;
      }
      if (filterStatus === 'DEN_HAN') {
        return g.dueCount > 0;
      }
      if (filterStatus === 'QUA_HAN') {
        return g.overdueCount > 0;
      }
      return true;
    }).sort((a, b) => {
      // Ưu tiên đưa các thú cưng có báo cáo cần đánh giá lên đầu bảng
      const aNeedsEval = a.pendingEvalCount > 0 ? 1 : 0;
      const bNeedsEval = b.pendingEvalCount > 0 ? 1 : 0;
      if (bNeedsEval !== aNeedsEval) return bNeedsEval - aNeedsEval;
      if (b.pendingEvalCount !== a.pendingEvalCount) return b.pendingEvalCount - a.pendingEvalCount;
      const timeA = a.ngayBanGiaoThucTe ? new Date(a.ngayBanGiaoThucTe).getTime() : 0;
      const timeB = b.ngayBanGiaoThucTe ? new Date(b.ngayBanGiaoThucTe).getTime() : 0;
      return timeB - timeA;
    });
  }, [allReports, searchTerm, filterStatus]);

  const totalElements = petGroups.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const paginatedGroups = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return petGroups.slice(start, start + pageSize);
  }, [petGroups, currentPage, pageSize]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
    setCurrentPage(1);
  };

  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [staffComment, setStaffComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openLightbox = (images, index = 0, title = '') => {
    const validImages = (images || []).filter(Boolean);
    if (validImages.length === 0) return;
    setLightbox({
      images: validImages,
      index: Math.max(0, Math.min(index, validImages.length - 1)),
      title
    });
  };

  useEffect(() => {
    if (!lightbox) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === 'ArrowLeft' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null
        );
      } else if (e.key === 'ArrowRight' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox]);

  const handleOpenDetail = (report) => {
    const latestEval = Array.isArray(report.danhGias) && report.danhGias.length > 0
      ? report.danhGias[report.danhGias.length - 1]
      : null;
    setSelectedReport(report);
    setSelectedImageIdx(0);
    setRatingStars(report.soSaoDanhGia ?? latestEval?.soSao ?? 5);
    setStaffComment(report.nhanXetTrungTam ?? latestEval?.nhanXet ?? '');
    setIsDetailModalOpen(true);
  };

  const handleConfirmEvaluation = async () => {
    if (!selectedReport) return;
    setSubmitting(true);
    try {
      const res = await evaluateReport(selectedReport.id, ratingStars, staffComment.trim());
      if (res?.success !== false) {
        const wasDeceased = selectedReport.tinhTrangSucKhoe === 'QUA_DOI';
        setIsDetailModalOpen(false);
        setSelectedReport(null);
        await loadReports();
        if (refreshData) await refreshData();
        showToast(
          wasDeceased
            ? 'Đã xác nhận báo cáo và khóa các kỳ báo cáo sau!'
            : 'Đã đánh giá và xác nhận báo cáo!',
          'success'
        );
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xác nhận báo cáo'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Báo Cáo Sau Nhận Nuôi"
        icon={CalendarHeart}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo tên thú cưng, người nhận nuôi, nội dung báo cáo..."
        onReset={handleResetFilters}
      >
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả thú cưng</option>
          <option value="CHO_XAC_NHAN">Có báo cáo chờ xác nhận</option>
          <option value="CHO_PHAN_HOI">Có báo cáo chờ đánh giá</option>
          <option value="DA_DANH_GIA">Đã có đánh giá</option>
          <option value="DA_NOP">Đã nộp báo cáo</option>
          <option value="DEN_HAN">Có kỳ đến hạn hôm nay</option>
          <option value="QUA_HAN">Có kỳ quá hạn</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 py-14 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
          <span className="text-xs font-medium">Đang tải danh sách báo cáo theo từng thú cưng...</span>
        </div>
      ) : paginatedGroups.length === 0 ? (
        <EmptyState
          title="Không tìm thấy báo cáo thú cưng"
          description="Chưa có thú cưng đã bàn giao hoặc báo cáo phù hợp với bộ lọc"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Thú cưng</th>
                  <th className="px-4 py-3.5">Người nhận nuôi</th>
                  <th className="px-4 py-3.5">Ngày bàn giao</th>
                  <th className="px-4 py-3.5">Tiến độ (3 kỳ)</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedGroups.map((group) => {
                  const isExpanded = Boolean(expandedPets[group.key]);
                  const isPriority = group.pendingEvalCount > 0;

                  return (
                    <React.Fragment key={group.key}>
                      <tr
                        onClick={() => togglePetExpand(group.key)}
                        className={`cursor-pointer transition ${
                          isPriority
                            ? isExpanded
                              ? 'bg-amber-50/80 font-semibold text-slate-900'
                              : 'bg-amber-50/55 hover:bg-amber-50/85 font-semibold text-slate-900'
                            : isExpanded
                              ? 'bg-slate-50/90'
                              : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* Thú cưng */}
                        <td className={`px-4 py-3.5 whitespace-nowrap ${isPriority ? 'shadow-[inset_3px_0_0_0_#f59e0b]' : ''}`}>
                          <div className="flex items-center gap-3">
                            <img
                              src={group.hinhAnhThuCung || FALLBACK_IMAGE}
                              alt={group.tenThuCung}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white flex-shrink-0"
                            />
                            <div>
                              <div className={isPriority ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-800'}>{group.tenThuCung}</div>
                              <div className={`text-[11px] ${isPriority ? 'font-semibold text-slate-700' : 'text-slate-400'}`}>
                                {group.loaiThuCung || 'Thú cưng'}
                                {group.gioiTinhThuCung ? ` • ${group.gioiTinhThuCung}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Người nhận nuôi */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className={`inline-flex items-center gap-1.5 ${isPriority ? 'font-bold text-slate-950' : 'font-semibold text-slate-800'}`}>
                            <User className={`w-3.5 h-3.5 flex-shrink-0 ${isPriority ? 'text-amber-600' : 'text-slate-400'}`} />
                            <span>{group.tenNguoiNhanNuoi}</span>
                          </div>
                        </td>

                        {/* Ngày bàn giao */}
                        <td className={`px-4 py-3.5 whitespace-nowrap ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600 font-medium'}`}>
                          {group.ngayBanGiaoThucTe ? formatDateTime(group.ngayBanGiaoThucTe) : '—'}
                        </td>

                        {/* Tiến độ 3 kỳ */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {group.submittedCount} / 3 lần
                            </span>
                            <div className="flex items-center gap-1">
                              {group.periods.map((p, idx) => {
                                const lan = p.lanBaoCao || idx + 1;
                                const isSub = Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP';
                                const isLocked = Boolean(p.daKhoa);
                                const isDue = !isLocked && p.trangThai === 'DEN_HAN';
                                const isOverdue = !isLocked && p.trangThai === 'QUA_HAN';
                                return (
                                  <button
                                    key={p.id || idx}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isSub) {
                                        handleOpenDetail(p);
                                      } else {
                                        togglePetExpand(group.key);
                                      }
                                    }}
                                    title={
                                      isLocked
                                        ? `Lần ${lan}: Đã khóa`
                                        : isSub
                                          ? `Lần ${lan}: Đã nộp (bấm xem chi tiết)`
                                          : isOverdue
                                            ? `Lần ${lan}: Quá hạn`
                                            : isDue
                                              ? `Lần ${lan}: Đến hạn hôm nay`
                                              : `Lần ${lan}: Chưa đến hạn`
                                    }
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition ${
                                      isLocked
                                        ? 'bg-slate-200 text-slate-500 border-slate-300 line-through'
                                        : isSub
                                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                                          : isOverdue
                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                            : isDue
                                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                                              : 'bg-slate-100 text-slate-500 border-slate-200'
                                    }`}
                                  >
                                    Kỳ {lan}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </td>

                        {/* Trạng thái tổng quan */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {group.isDeceased && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-white border border-slate-800">
                                Bé đã mất (đã khóa kỳ sau)
                              </span>
                            )}
                            {group.isDeceasedPending && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                Báo mất — chờ xác nhận
                              </span>
                            )}
                            {group.pendingConfirmCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {group.pendingConfirmCount} chờ xác nhận
                              </span>
                            )}
                            {group.dueCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                {group.dueCount} đến hạn
                              </span>
                            )}
                            {group.overdueCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                {group.overdueCount} quá hạn
                              </span>
                            )}
                            {!group.isDeceased && !group.isDeceasedPending && group.pendingConfirmCount === 0 && group.dueCount === 0 && group.overdueCount === 0 && (
                              group.submittedCount >= 3 ? (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Hoàn tất 3 kỳ
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                  Đang theo dõi
                                </span>
                              )
                            )}
                          </div>
                        </td>

                        {/* Thao tác */}
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePetExpand(group.key);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                          >
                            <span>{isExpanded ? 'Thu gọn' : 'Chi tiết 3 kỳ'}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      </tr>

                      {/* BẢNG CHI TIẾT 3 KỲ BÁO CÁO KHI MỞ RỘNG */}
                      {isExpanded && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={6} className="px-4 py-3 sm:px-6">
                            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs text-slate-600">
                                  <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                                    <tr>
                                      <th className="px-3.5 py-2.5">Kỳ báo cáo</th>
                                      <th className="px-3.5 py-2.5">Hạn báo cáo</th>
                                      <th className="px-3.5 py-2.5">Ngày gửi</th>
                                      <th className="px-3.5 py-2.5">Nội dung &amp; sức khỏe</th>
                                      <th className="px-3.5 py-2.5">Trạng thái / Đánh giá</th>
                                      <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {group.periods.map((report, idx) => {
                                      const lan = report.lanBaoCao || idx + 1;
                                      const latestEval = Array.isArray(report.danhGias) && report.danhGias.length > 0
                                        ? report.danhGias[report.danhGias.length - 1]
                                        : null;
                                      const isEvaluated = Boolean(
                                        report.daDanhGia ||
                                        report.trangThaiXuLy === 'DA_DANH_GIA' ||
                                        latestEval ||
                                        report.soSaoDanhGia != null
                                      );
                                      const submittedAt = report.ngayNop || report.ngayBaoCao || null;
                                      const isSubmitted = Boolean(submittedAt) || report.trangThai === 'DA_NOP';
                                      const savedStars = report.soSaoDanhGia ?? latestEval?.soSao ?? null;
                                      const savedComment = report.nhanXetTrungTam ?? latestEval?.nhanXet ?? '';
                                      const isDeceasedReport = report.tinhTrangSucKhoe === 'QUA_DOI';
                                      const reportImages = getReportImages(report);
                                      const contentText = isDeceasedReport
                                        ? (report.nguyenNhanMat || 'Qua đời')
                                        : (report.noiDungChamSoc || formatReportHealth(report.tinhTrangSucKhoe));

                                      const isPendingEval = isSubmitted && !isEvaluated;

                                      return (
                                        <tr
                                          key={report.id}
                                          className={`transition ${
                                            isPendingEval
                                              ? 'bg-amber-50/55 hover:bg-amber-50/85 font-semibold text-slate-900'
                                              : isSubmitted
                                                ? 'hover:bg-emerald-50/30'
                                                : report.trangThai === 'QUA_HAN'
                                                  ? 'bg-rose-50/20'
                                                  : report.trangThai === 'DEN_HAN'
                                                    ? 'bg-amber-50/20'
                                                    : 'bg-white'
                                          }`}
                                        >
                                          <td className={`px-3.5 py-2.5 whitespace-nowrap ${isPendingEval ? 'shadow-[inset_3px_0_0_0_#f59e0b]' : ''}`}>
                                            <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-[11px]">
                                              Lần {lan} / 3
                                            </span>
                                            <span className={`ml-1.5 text-[11px] ${isPendingEval ? 'font-semibold text-slate-700' : 'text-slate-400'}`}>
                                              (+{lan * 30} ngày)
                                            </span>
                                          </td>

                                          <td className={`px-3.5 py-2.5 whitespace-nowrap ${isPendingEval ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                                            {formatDateTime(report.hanBaoCao)}
                                          </td>

                                          <td className="px-3.5 py-2.5 whitespace-nowrap">
                                            {isSubmitted ? (
                                              <span className={isPendingEval ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}>
                                                {formatDateTime(submittedAt)}
                                              </span>
                                            ) : (
                                              <span className="text-slate-400">Chưa gửi</span>
                                            )}
                                          </td>

                                          <td className="px-3.5 py-2.5 max-w-[280px]">
                                            {isSubmitted ? (
                                              <div className="flex items-center gap-2.5">
                                                {reportImages.length > 0 && (
                                                  <button
                                                    type="button"
                                                    onClick={() => openLightbox(reportImages, 0, `${group.tenThuCung} — Báo cáo Lần ${lan}/3`)}
                                                    className="relative group flex-shrink-0 rounded-md overflow-hidden cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                                    title="Nhấn để xem ảnh lớn"
                                                  >
                                                    <img
                                                      src={reportImages[0]}
                                                      alt={`Ảnh lần ${lan}`}
                                                      className="w-9 h-9 rounded-md object-cover border border-slate-200 group-hover:opacity-85 transition"
                                                    />
                                                    {reportImages.length > 1 && (
                                                      <span className="absolute -bottom-1 -right-1 px-1 rounded bg-slate-900 text-white text-[9px] font-bold">
                                                        +{reportImages.length - 1}
                                                      </span>
                                                    )}
                                                  </button>
                                                )}
                                                <div className="min-w-0">
                                                  <div className="flex items-center gap-1.5">
                                                    <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${getReportHealthBadgeCls(report.tinhTrangSucKhoe)}`}>
                                                      {formatReportHealth(report.tinhTrangSucKhoe)}
                                                    </span>
                                                    {isDeceasedReport && report.ngayThuCungMat && (
                                                      <span className="text-[11px] text-rose-700 font-medium">
                                                        Ngày mất: {formatDateOnlyVN(report.ngayThuCungMat)}
                                                      </span>
                                                    )}
                                                    {!isDeceasedReport && report.canNang != null && (
                                                      <span className="text-[11px] text-slate-500">• {report.canNang} kg</span>
                                                    )}
                                                  </div>
                                                  <div className="text-slate-700 truncate mt-0.5" title={contentText}>
                                                    {contentText || 'Đã gửi báo cáo'}
                                                  </div>
                                                  {savedComment && (
                                                    <div className="text-[11px] text-emerald-700 truncate" title={savedComment}>
                                                      Phản hồi: {savedComment}
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            ) : (
                                              <span className="text-slate-400 italic">
                                                {report.daKhoa ? 'Kỳ báo cáo đã bị khóa' : 'Chưa có nội dung'}
                                              </span>
                                            )}
                                          </td>

                                          <td className="px-3.5 py-2.5 whitespace-nowrap">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              {report.daKhoa ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 border border-slate-300 font-bold text-[11px]">
                                                  <Lock className="w-3 h-3" />
                                                  Đã khóa
                                                </span>
                                              ) : (
                                                <StatusBadge status={report.trangThai || (isSubmitted ? 'DA_NOP' : 'CHUA_DEN_HAN')} />
                                              )}
                                              {isSubmitted && (
                                                Boolean(report.daXacNhan || report.ngayXacNhan) ? (
                                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                                                    <ShieldCheck className="w-3 h-3" />
                                                    Đã xác nhận
                                                  </span>
                                                ) : (
                                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[11px]">
                                                    <Clock className="w-3 h-3" />
                                                    Chờ xác nhận
                                                  </span>
                                                )
                                              )}
                                              {isSubmitted && isEvaluated && savedStars != null && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                                                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                                  {savedStars}/5
                                                </span>
                                              )}
                                            </div>
                                          </td>

                                          <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                                            <button
                                              type="button"
                                              onClick={() => handleOpenDetail(report)}
                                              disabled={!isSubmitted}
                                              className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-300 rounded-lg font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-45 disabled:cursor-not-allowed"
                                              title={
                                                report.daKhoa
                                                  ? 'Kỳ báo cáo này đã bị khóa'
                                                  : isSubmitted
                                                    ? 'Xem chi tiết, xác nhận & đánh giá báo cáo'
                                                    : 'Người nhận nuôi chưa nộp kỳ báo cáo này'
                                              }
                                            >
                                              <Eye className="w-3.5 h-3.5" />
                                              <span>
                                                {report.daKhoa
                                                  ? 'Đã khóa'
                                                  : isSubmitted
                                                    ? (Boolean(report.daXacNhan || report.ngayXacNhan) ? 'Xem / Đánh giá' : 'Xác nhận')
                                                    : 'Chưa nộp'}
                                              </span>
                                            </button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalElements}
            pageSize={pageSize}
          />
        </div>
      )}

      {selectedReport && (() => {
        const modalImages = getReportImages(selectedReport);
        const activeImageUrl = modalImages[selectedImageIdx] || modalImages[0] || selectedReport.hinhAnhThuCung || FALLBACK_IMAGE;
        const isDeceasedSelected = selectedReport.tinhTrangSucKhoe === 'QUA_DOI';

        return (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Báo Cáo Lần ${selectedReport.lanBaoCao || 1}/3: ${selectedReport.tenThuCung}`}
          size="md"
        >
          <div className="space-y-4 text-xs leading-relaxed">
            {modalImages.length > 0 ? (
              <div className="space-y-2">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openLightbox(modalImages, selectedImageIdx, `${selectedReport.tenThuCung} — Báo cáo Lần ${selectedReport.lanBaoCao || 1}/3`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openLightbox(modalImages, selectedImageIdx, `${selectedReport.tenThuCung} — Báo cáo Lần ${selectedReport.lanBaoCao || 1}/3`);
                    }
                  }}
                  title="Nhấn để xem ảnh kích thước lớn"
                  className="relative group rounded-xl overflow-hidden shadow-sm border border-slate-200 cursor-zoom-in bg-slate-100"
                >
                  <img
                    src={activeImageUrl}
                    alt={selectedReport.tenThuCung}
                    className="w-full h-56 object-cover group-hover:scale-[1.01] transition duration-200"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-end justify-end p-2.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-semibold opacity-90 group-hover:opacity-100 transition shadow-sm">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Xem ảnh lớn{modalImages.length > 1 ? ` (${selectedImageIdx + 1}/${modalImages.length})` : ''}</span>
                    </span>
                  </div>
                </div>
                {modalImages.length > 1 && (
                  <div className="grid grid-cols-5 gap-2">
                    {modalImages.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImageIdx(idx)}
                        className={`aspect-square rounded-lg overflow-hidden border-2 transition ${
                          idx === selectedImageIdx
                            ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img src={imgUrl} alt={`Ảnh ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-400">
                Không có ảnh minh chứng đính kèm
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl text-slate-600 border border-slate-200/70">
              <div>Người nhận nuôi: <strong>{selectedReport.tenNguoiNhanNuoi || selectedReport.nguoiNhanNuoi}</strong></div>
              <div>Kỳ báo cáo: <strong>Lần {selectedReport.lanBaoCao || 1} / 3</strong></div>
              <div>Hạn báo cáo: <strong>{formatDateTime(selectedReport.hanBaoCao)}</strong></div>
              <div>Ngày gửi: <strong>{formatDateTime(selectedReport.ngayNop || selectedReport.ngayBaoCao)}</strong></div>
              <div>
                Sức khỏe:{' '}
                <strong className={getReportHealthTextCls(selectedReport.tinhTrangSucKhoe)}>
                  {formatReportHealth(selectedReport.tinhTrangSucKhoe)}
                </strong>
              </div>
              {isDeceasedSelected ? (
                <div>
                  Ngày thú cưng mất:{' '}
                  <strong className="text-rose-700">{formatDateOnlyVN(selectedReport.ngayThuCungMat)}</strong>
                </div>
              ) : (
                <>
                  <div>Cân nặng: <strong>{selectedReport.canNang != null ? `${selectedReport.canNang} kg` : '—'}</strong></div>
                  <div>Ăn uống: <strong>{selectedReport.tinhTrangAnUong || '—'}</strong></div>
                  <div>Sinh hoạt: <strong>{selectedReport.tinhTrangSinhHoat || '—'}</strong></div>
                  {selectedReport.tinhTrangBenhLy && (
                    <div className="col-span-2">Bệnh lý: <strong>{selectedReport.tinhTrangBenhLy}</strong></div>
                  )}
                </>
              )}
            </div>

            {isDeceasedSelected ? (
              <div>
                <label className="font-bold text-rose-800 block mb-1">Nguyên nhân thú cưng mất:</label>
                <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-200 text-slate-800 whitespace-pre-line">
                  {selectedReport.nguyenNhanMat || '—'}
                </div>
                {selectedReport.ghiChu && (
                  <p className="mt-2 text-slate-600">
                    <strong>Ghi chú thêm:</strong> {selectedReport.ghiChu}
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nội dung báo cáo:</label>
                <div className="p-3 bg-white rounded-xl border border-slate-200 text-slate-700 italic whitespace-pre-line">
                  "{selectedReport.noiDungChamSoc || formatReportHealth(selectedReport.tinhTrangSucKhoe)}"
                </div>
              </div>
            )}

            {Boolean(selectedReport.daXacNhan || selectedReport.ngayXacNhan) && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Báo cáo đã được xác nhận
                  {selectedReport.tenNguoiXacNhan ? ` bởi ${selectedReport.tenNguoiXacNhan}` : ''}
                  {selectedReport.ngayXacNhan ? ` lúc ${formatDateTime(selectedReport.ngayXacNhan)}` : ''}.
                </span>
              </div>
            )}

            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-100 space-y-3">
              <div>
                <label className="font-bold text-emerald-900 block mb-1">Mức độ đánh giá:</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= ratingStars ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-emerald-800 ml-2">
                    {ratingStars} / 5 sao
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-emerald-900 block mb-1">Nhận xét phản hồi:</label>
                <textarea
                  rows="3"
                  value={staffComment}
                  onChange={(e) => setStaffComment(e.target.value)}
                  placeholder="Nhập nhận xét phản hồi..."
                  className="w-full p-2.5 rounded-lg border border-emerald-200 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmEvaluation}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-xs transition disabled:opacity-50"
              >
                {submitting
                  ? 'Đang xử lý...'
                  : Boolean(selectedReport.daXacNhan || selectedReport.ngayXacNhan)
                    ? 'Cập nhật đánh giá'
                    : 'Xác nhận báo cáo'}
              </button>
            </div>
          </div>
        </Modal>
        );
      })()}

      {/* LIGHTBOX XEM ẢNH KÍCH THƯỚC LỚN */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-6"
          onClick={() => setLightbox(null)}
        >
          {/* Thanh tiêu đề & nút đóng */}
          <div
            className="w-full max-w-5xl flex items-center justify-between text-white mb-3 gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{lightbox.title || 'Ảnh báo cáo'}</p>
              {lightbox.images.length > 1 && (
                <p className="text-xs text-white/70">
                  Ảnh {lightbox.index + 1} / {lightbox.images.length}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition flex-shrink-0"
              title="Đóng (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Khu vực ảnh lớn & điều hướng trái/phải */}
          <div
            className="relative w-full max-w-5xl flex items-center justify-center flex-1 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {lightbox.images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox((prev) =>
                    prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null
                  )
                }
                className="absolute left-0 sm:left-2 z-10 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 transition"
                title="Ảnh trước"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={lightbox.images[lightbox.index]}
              alt={`Ảnh lớn ${lightbox.index + 1}`}
              className="max-h-[76vh] max-w-full w-auto h-auto rounded-xl object-contain shadow-2xl select-none"
            />

            {lightbox.images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox((prev) =>
                    prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
                  )
                }
                className="absolute right-0 sm:right-2 z-10 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 transition"
                title="Ảnh tiếp theo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Dải ảnh thu nhỏ khi có nhiều ảnh */}
          {lightbox.images.length > 1 && (
            <div
              className="mt-3 flex items-center justify-center gap-2 max-w-full overflow-x-auto py-1"
              onClick={(e) => e.stopPropagation()}
            >
              {lightbox.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setLightbox((prev) => (prev ? { ...prev, index: idx } : null))}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 flex-shrink-0 transition ${
                    idx === lightbox.index
                      ? 'border-emerald-400 ring-2 ring-emerald-400/40 opacity-100'
                      : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`Thu nhỏ ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
