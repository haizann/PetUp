import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  ClipboardList,
  CheckCircle2,
  XCircle,
  Eye,
  Calendar,
  Phone,
  Mail,
  MapPin,
  User,
  PawPrint,
  AlertCircle,
  FileText,
  Loader2,
  Camera,
  ZoomIn,
  CalendarClock,
  Edit2,
  ArrowLeft,
  Star,
  Clock,
  Handshake,
  CalendarHeart,
  ShieldCheck
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  Pagination,
  EmptyState
} from '../../components/admin/shared/AdminShared';

const formatNhomTuoi = (nhomTuoi) => {
  switch (nhomTuoi) {
    case 'BE_CON': return 'Bé con';
    case 'TRUONG_THANH': return 'Trưởng thành';
    case 'LON_TUOI': return 'Lớn tuổi';
    default: return nhomTuoi || '—';
  }
};

const formatGioiTinh = (gioiTinh) => {
  switch (gioiTinh) {
    case 'DUC': return 'Đực';
    case 'CAI': return 'Cái';
    default: return gioiTinh || '—';
  }
};

const formatDateTimeVN = (isoStr) => {
  if (!isoStr) return null;
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr).replace('T', ' ').substring(0, 16);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return String(isoStr).replace('T', ' ').substring(0, 16);
  }
};

const splitDateAndTimeVN = (isoStr) => {
  if (!isoStr) return { dateText: '—', timeText: '—' };
  try {
    const d = new Date(isoStr);
    if (!Number.isNaN(d.getTime())) {
      const pad = (n) => String(n).padStart(2, '0');
      return {
        dateText: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
        timeText: `${pad(d.getHours())}:${pad(d.getMinutes())}`
      };
    }
  } catch {
    // fallback parse
  }
  const str = String(isoStr);
  if (str.includes('T')) {
    const [dPart, tPart] = str.split('T');
    return {
      dateText: dPart || '—',
      timeText: tPart ? tPart.substring(0, 5) : '—'
    };
  }
  return { dateText: str.substring(0, 10), timeText: '—' };
};

export default function QuanLyDonNhanNuoi() {
  const { updateAdoptionStatus, cancelAdoption, scheduleAppointment, evaluateReport, refreshData } = useAdminData();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const canManageQuestions = currentUser?.vaiTro === 'ADMIN' || currentUser?.vaiTro === 'QUAN_LY';
  const isManager = currentUser?.vaiTro === 'QUAN_LY';

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const [tuKhoa, setTuKhoa] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [trangThaiLoc, setTrangThaiLoc] = useState('ALL');
  const [trangThaiOptions, setTrangThaiOptions] = useState([]);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const res = await apiClient.getTuyChon('trang-thai-nhan-nuoi');
        if (res.success) setTrangThaiOptions(res.data || []);
      } catch (err) {
        console.error('Lỗi khi tải tùy chọn trạng thái nhận nuôi:', err);
      }
    };
    loadOptions();
  }, []);

  const loadApplications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterAdoptions({
        keyword: tuKhoa.trim() || undefined,
        trangThai: trangThaiLoc !== 'ALL' ? trangThaiLoc : undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        setApplications(res.data.content || []);
        setTotalElements(res.data.totalElements || 0);
        setTotalPages(res.data.totalPages || 1);
      } else if (!silent) {
        setApplications([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách hồ sơ nhận nuôi:', err);
      if (!silent) {
        setApplications([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tuKhoa, trangThaiLoc, currentPage, pageSize]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useRealtimeSync(['adoptions', 'handovers', 'reports', 'pets'], () => {
    loadApplications({ silent: true });
  });

  const handleResetFilters = () => {
    setTuKhoa('');
    setTrangThaiLoc('ALL');
    setCurrentPage(1);
  };

  // Trạng thái trang chi tiết khảo sát & hồ sơ nhận nuôi
  const [selectedApp, setSelectedApp] = useState(null);
  const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
  const [detailTab, setDetailTab] = useState('ALL');
  const [loadingSurvey, setLoadingSurvey] = useState(false);
  const [surveyDetail, setSurveyDetail] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  // Danh sách báo cáo sau nhận nuôi của hồ sơ này & state đánh giá riêng từng báo cáo
  const [postReports, setPostReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportDrafts, setReportDrafts] = useState({});

  // Modal xác nhận phê duyệt
  const [isApproveConfirmOpen, setIsApproveConfirmOpen] = useState(false);

  // Modal xác nhận từ chối
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  // Modal hủy đơn đã duyệt / đã hẹn lịch (chỉ Quản lý)
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelTargetApp, setCancelTargetApp] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Modal hẹn lịch / điều chỉnh lịch hẹn
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    ngayHenDate: '',
    ngayHenTime: '09:00',
    ghiChuHen: ''
  });

  const initReportDrafts = (reportsList) => {
    const drafts = {};
    (reportsList || []).forEach((rep) => {
      const latestEval = Array.isArray(rep.danhGias) && rep.danhGias.length > 0
        ? rep.danhGias[rep.danhGias.length - 1]
        : null;
      const existingStars = rep.soSaoDanhGia ?? latestEval?.soSao ?? 5;
      const existingComment = rep.nhanXetTrungTam ?? latestEval?.nhanXet ?? '';
      drafts[rep.id] = {
        soSao: existingStars,
        nhanXet: existingComment,
        saving: false
      };
    });
    setReportDrafts(drafts);
  };

  const fetchDetailAndReports = useCallback(async (appId, fallbackNguoiDungId = null) => {
    setLoadingSurvey(true);
    setLoadingReports(true);
    try {
      const [surveyRes, reportsRes] = await Promise.all([
        apiClient.getChiTietPhieuKhaoSat(appId),
        apiClient.getReportsByHoSo(appId)
      ]);

      let resolvedApplicantId = fallbackNguoiDungId;
      if (surveyRes && surveyRes.success && surveyRes.data) {
        setSurveyDetail(surveyRes.data);
        if (surveyRes.data.nguoiDangKy?.id) {
          resolvedApplicantId = surveyRes.data.nguoiDangKy.id;
        }
      } else {
        setSurveyDetail(null);
      }

      const mergedById = new Map();
      if (reportsRes && reportsRes.success && Array.isArray(reportsRes.data)) {
        reportsRes.data.forEach((r) => {
          if (r && r.id) mergedById.set(String(r.id), r);
        });
      }

      if (resolvedApplicantId) {
        const userReportsRes = await apiClient.getReportsByNguoiDung(resolvedApplicantId);
        if (userReportsRes && userReportsRes.success && Array.isArray(userReportsRes.data)) {
          userReportsRes.data.forEach((r) => {
            if (r && r.id) mergedById.set(String(r.id), r);
          });
        }
      }

      const combinedList = Array.from(mergedById.values()).sort((a, b) => {
        const lanA = a.lanBaoCao ?? 99;
        const lanB = b.lanBaoCao ?? 99;
        if (lanA !== lanB) return lanA - lanB;
        const tA = (a.ngayNop || a.ngayBaoCao) ? new Date(a.ngayNop || a.ngayBaoCao).getTime() : 0;
        const tB = (b.ngayNop || b.ngayBaoCao) ? new Date(b.ngayNop || b.ngayBaoCao).getTime() : 0;
        return tA - tB;
      });

      setPostReports(combinedList);
      initReportDrafts(combinedList);
    } catch (err) {
      console.error('Lỗi khi tải chi tiết hồ sơ nhận nuôi:', err);
      setSurveyDetail(null);
      setPostReports([]);
    } finally {
      setLoadingSurvey(false);
      setLoadingReports(false);
    }
  }, []);

  const handleOpenSurvey = async (app) => {
    setSelectedApp(app);
    setDetailTab('ALL');
    setIsDetailViewOpen(true);
    await fetchDetailAndReports(app.id, app.nguoiDungId);
  };

  const handleCloseDetailView = () => {
    setIsDetailViewOpen(false);
    setSelectedApp(null);
    setSurveyDetail(null);
    setPostReports([]);
  };

  // Mở modal xác nhận phê duyệt (chỉ thực hiện từ trang chi tiết khảo sát)
  const handleOpenApproveConfirm = () => {
    setIsApproveConfirmOpen(true);
  };

  const handleConfirmApprove = async () => {
    if (!selectedApp) return;
    setSubmitting(true);
    try {
      const res = await updateAdoptionStatus(selectedApp.id, 'DA_DUYET', '');
      if (res?.success !== false) {
        setIsApproveConfirmOpen(false);
        setSelectedApp((prev) => (prev ? { ...prev, trangThai: 'DA_DUYET' } : prev));
        await Promise.all([
          fetchDetailAndReports(selectedApp.id),
          loadApplications()
        ]);
        if (refreshData) await refreshData();
        showToast(
          `Đã phê duyệt đơn nhận nuôi của ${surveyDetail?.nguoiDangKy?.hoTen || selectedApp.tenNguoiDung || selectedApp.nguoiNop}! Các đơn còn lại của thú cưng này đã tự động từ chối và bài đăng đã được ẩn.`,
          'success'
        );
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể phê duyệt đơn'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Mở modal xác nhận từ chối (chỉ thực hiện từ trang chi tiết khảo sát)
  const handleOpenReject = () => {
    setRejectReason('');
    setIsRejectModalOpen(true);
  };

  // Mở modal hủy đơn đã duyệt / đã hẹn lịch (Quản lý)
  const handleOpenCancel = (app) => {
    const targetApp = app || selectedApp;
    if (!targetApp) return;
    setCancelTargetApp(targetApp);
    setCancelReason('');
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    const target = cancelTargetApp || selectedApp;
    if (!target) return;
    if (!cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy đơn nhận nuôi!', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await cancelAdoption(target.id, cancelReason.trim());
      if (res?.success !== false) {
        setIsCancelModalOpen(false);
        setCancelTargetApp(null);
        if (selectedApp && String(selectedApp.id) === String(target.id)) {
          setSelectedApp((prev) => (prev ? {
            ...prev,
            trangThai: 'DA_HUY',
            trangThaiBanGiao: (prev.phieuBanGiaoId || prev.ngayHen) ? 'DA_HUY' : prev.trangThaiBanGiao,
            lyDoHuy: cancelReason.trim()
          } : prev));
        }
        await loadApplications();
        if (isDetailViewOpen && selectedApp && String(selectedApp.id) === String(target.id)) {
          await fetchDetailAndReports(target.id);
        }
        if (refreshData) await refreshData();
        showToast('Đã hủy đơn nhận nuôi, mở lại bài đăng và đưa thú cưng về trạng thái Chờ nhận nuôi!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể hủy đơn nhận nuôi'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!selectedApp) return;
    if (!rejectReason.trim()) {
      showToast('Vui lòng nhập lý do từ chối đơn nhận nuôi!', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await updateAdoptionStatus(selectedApp.id, 'TU_CHOI', rejectReason.trim());
      if (res?.success !== false) {
        setIsRejectModalOpen(false);
        setSelectedApp((prev) => (prev ? { ...prev, trangThai: 'TU_CHOI', lyDoHuy: rejectReason.trim() } : prev));
        await Promise.all([
          fetchDetailAndReports(selectedApp.id),
          loadApplications()
        ]);
        if (refreshData) refreshData();
        showToast('Đã từ chối đơn đăng ký nhận nuôi!', 'warning');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể từ chối đơn'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSchedule = (app) => {
    const targetApp = app || selectedApp;
    if (!targetApp) return;
    setSelectedApp(targetApp);
    let defaultDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    let defaultTime = '09:00';

    const existingNgayHen = (isDetailViewOpen && surveyDetail?.ngayHen) ? surveyDetail.ngayHen : targetApp.ngayHen;
    const existingGhiChuHen = (isDetailViewOpen && surveyDetail?.ghiChuHen) ? surveyDetail.ghiChuHen : targetApp.ghiChuHen;

    if (existingNgayHen) {
      const str = String(existingNgayHen);
      if (str.includes('T')) {
        const [dPart, tPart] = str.split('T');
        if (dPart) defaultDate = dPart;
        if (tPart && tPart.length >= 5) defaultTime = tPart.substring(0, 5);
      } else if (str.length >= 10) {
        defaultDate = str.substring(0, 10);
      }
    }

    setScheduleForm({
      ngayHenDate: defaultDate,
      ngayHenTime: defaultTime,
      ghiChuHen: existingGhiChuHen || ''
    });
    setIsScheduleModalOpen(true);
  };

  const handleSubmitSchedule = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    if (!scheduleForm.ngayHenDate || !scheduleForm.ngayHenTime) {
      showToast('Vui lòng chọn đầy đủ ngày hẹn và giờ hẹn!', 'warning');
      return;
    }

    const combinedNgayHen = `${scheduleForm.ngayHenDate}T${scheduleForm.ngayHenTime}:00`;
    setSubmitting(true);
    try {
      const res = await scheduleAppointment(selectedApp.id, {
        ngayHen: combinedNgayHen,
        ghiChuHen: scheduleForm.ghiChuHen.trim()
      });
      if (res?.success !== false) {
        const hasPrevSchedule = Boolean(surveyDetail?.ngayHen || selectedApp.ngayHen || selectedApp.trangThaiBanGiao === 'CHO_BAN_GIAO');
        setIsScheduleModalOpen(false);
        setSelectedApp((prev) => (prev ? { ...prev, ngayHen: combinedNgayHen, ghiChuHen: scheduleForm.ghiChuHen.trim() } : prev));
        await loadApplications();
        if (isDetailViewOpen) {
          await fetchDetailAndReports(selectedApp.id);
        }
        if (refreshData) refreshData();
        showToast(
          hasPrevSchedule
            ? `Đã cập nhật lịch hẹn nhận nuôi cho thú cưng ${selectedApp.tenThuCung}!`
            : `Đã tạo lịch hẹn nhận nuôi cho thú cưng ${selectedApp.tenThuCung}!`,
          'success'
        );
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu lịch hẹn'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Xử lý thay đổi số sao / nhận xét riêng cho từng báo cáo
  const handleReportDraftChange = (reportId, field, value) => {
    setReportDrafts((prev) => ({
      ...prev,
      [reportId]: {
        ...(prev[reportId] || { soSao: 5, nhanXet: '', saving: false }),
        [field]: value
      }
    }));
  };

  // Lưu đánh giá riêng cho một báo cáo cụ thể xuống Backend/Database
  const handleSaveReportEvaluation = async (report) => {
    const draft = reportDrafts[report.id] || { soSao: 5, nhanXet: '' };
    const stars = Number(draft.soSao);
    if (!stars || stars < 1 || stars > 5) {
      showToast('Vui lòng chọn mức đánh giá từ 1 đến 5 sao!', 'warning');
      return;
    }

    handleReportDraftChange(report.id, 'saving', true);
    try {
      const res = await evaluateReport(report.id, stars, (draft.nhanXet || '').trim());
      if (res?.success !== false) {
        if (selectedApp?.id) {
          await fetchDetailAndReports(
            selectedApp.id,
            surveyDetail?.nguoiDangKy?.id || selectedApp?.nguoiDungId
          );
        }
        if (refreshData) refreshData();
        showToast('Đã lưu đánh giá báo cáo tình trạng thú cưng vào hệ thống!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu đánh giá báo cáo'), 'error');
        handleReportDraftChange(report.id, 'saving', false);
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
      handleReportDraftChange(report.id, 'saving', false);
    }
  };

  const shortAppCode = (id) => {
    if (!id) return 'HS---';
    return 'HS-' + String(id).replace(/-/g, '').substring(0, 6).toUpperCase();
  };

  // Trạng thái hiện tại của hồ sơ đang xem chi tiết
  const currentAppStatus = surveyDetail?.trangThaiHoSo || selectedApp?.trangThai || '';
  const isPendingDecision = currentAppStatus === 'CHO_DUYET';
  const isApprovedForSchedule = currentAppStatus === 'DA_DUYET';
  const isHandedOver = currentAppStatus === 'DA_BAN_GIAO' || surveyDetail?.trangThaiBanGiao === 'DA_BAN_GIAO';

  const currentNgayHen = surveyDetail?.ngayHen || selectedApp?.ngayHen || null;
  const currentGhiChuHen = surveyDetail?.ghiChuHen || selectedApp?.ghiChuHen || '';
  const { dateText: henDateText, timeText: henTimeText } = splitDateAndTimeVN(currentNgayHen);

  // Gom nhóm các thú cưng đã nhận nuôi & 3 kỳ báo cáo của người gửi đơn này
  const applicantPetGroups = (() => {
    const map = new Map();
    for (const r of postReports) {
      const key = String(r.hoSoNhanNuoiId || r.thuCungId || r.id);
      if (!map.has(key)) {
        const isCurrentAppPet = Boolean(
          selectedApp?.id && String(r.hoSoNhanNuoiId) === String(selectedApp.id)
        );
        map.set(key, {
          key,
          hoSoNhanNuoiId: r.hoSoNhanNuoiId,
          thuCungId: r.thuCungId,
          tenThuCung: r.tenThuCung || (isCurrentAppPet ? (surveyDetail?.thuCung?.tenThuCung || selectedApp?.tenThuCung) : 'Thú cưng'),
          loaiThuCung: r.loaiThuCung || (isCurrentAppPet ? (surveyDetail?.thuCung?.loai || selectedApp?.loaiThuCung) : ''),
          gioiTinhThuCung: r.gioiTinhThuCung || (isCurrentAppPet ? (surveyDetail?.thuCung?.gioiTinh || selectedApp?.gioiTinhThuCung) : ''),
          hinhAnhThuCung: r.hinhAnhThuCung || (isCurrentAppPet ? (surveyDetail?.thuCung?.hinhAnh || selectedApp?.hinhAnhThuCung) : '') || r.hinhAnh || FALLBACK_PET_IMAGE,
          ngayBanGiaoThucTe: r.ngayBanGiaoThucTe || (isCurrentAppPet ? (surveyDetail?.ngayBanGiaoThucTe || selectedApp?.ngayBanGiaoThucTe) : null),
          isCurrentAppPet,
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
      const starValues = g.periods
        .map((p) => {
          const latestEval = Array.isArray(p.danhGias) && p.danhGias.length > 0
            ? p.danhGias[p.danhGias.length - 1]
            : null;
          return p.soSaoDanhGia ?? latestEval?.soSao ?? null;
        })
        .filter((s) => s != null && Number(s) > 0)
        .map(Number);
      const avgPetStars = starValues.length > 0
        ? (starValues.reduce((sum, v) => sum + v, 0) / starValues.length).toFixed(1)
        : null;

      return {
        ...g,
        submittedCount,
        evaluatedCount: starValues.length,
        avgPetStars
      };
    });

    // Ưu tiên hiển thị thú cưng của đơn đang xem lên đầu, sau đó tới các thú cưng đã nhận nuôi khác
    groups.sort((a, b) => {
      if (a.isCurrentAppPet && !b.isCurrentAppPet) return -1;
      if (!a.isCurrentAppPet && b.isCurrentAppPet) return 1;
      return 0;
    });
    return groups;
  })();

  const applicantReportStats = (() => {
    const totalAdoptedPets = applicantPetGroups.length;
    const totalPeriods = postReports.length;
    const totalSubmitted = postReports.filter(
      (p) => Boolean(p.ngayNop || p.ngayBaoCao) || p.trangThai === 'DA_NOP'
    ).length;
    const allStars = postReports
      .map((p) => {
        const latestEval = Array.isArray(p.danhGias) && p.danhGias.length > 0
          ? p.danhGias[p.danhGias.length - 1]
          : null;
        return p.soSaoDanhGia ?? latestEval?.soSao ?? null;
      })
      .filter((s) => s != null && Number(s) > 0)
      .map(Number);
    const avgStars = allStars.length > 0
      ? (allStars.reduce((sum, v) => sum + v, 0) / allStars.length).toFixed(1)
      : null;

    return {
      totalAdoptedPets,
      totalPeriods,
      totalSubmitted,
      evaluatedCount: allStars.length,
      avgStars
    };
  })();

  return (
    <div className="space-y-6">
      {!isDetailViewOpen ? (
        /* =====================================================================
           I. TRANG QUẢN LÝ DANH SÁCH ĐƠN ĐĂNG KÝ NHẬN NUÔI
           (Không duyệt / từ chối trực tiếp trên bảng, tập trung vào nút Khảo sát)
           ===================================================================== */
        <>
          <PageHeader
            title="Đơn Đăng Ký Nhận Nuôi"
            icon={ClipboardList}
            actionLabel={canManageQuestions ? 'Câu hỏi khảo sát' : undefined}
            onAction={canManageQuestions ? () => navigate('/admin/survey-questions') : undefined}
          />

          <SearchFilterBar
            searchValue={tuKhoa}
            onSearchChange={(val) => {
              setTuKhoa(val);
              setCurrentPage(1);
            }}
            searchPlaceholder="Tìm theo người đăng ký, SĐT, tên thú cưng..."
            onReset={handleResetFilters}
          >
            <select
              value={trangThaiLoc}
              onChange={(e) => { setTrangThaiLoc(e.target.value); setCurrentPage(1); }}
              className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              {trangThaiOptions.map(o => (
                <option key={o.code} value={o.code}>{o.label}</option>
              ))}
            </select>
          </SearchFilterBar>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 py-14 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
              <span className="text-xs font-medium">Đang tải danh sách đơn đăng ký nhận nuôi...</span>
            </div>
          ) : applications.length === 0 ? (
            <EmptyState
              title="Không tìm thấy đơn đăng ký"
              description="Chưa có hồ sơ nhận nuôi phù hợp với bộ lọc"
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                    <tr>
                      <th className="px-4 py-3.5">Mã đơn</th>
                      <th className="px-4 py-3.5">Người đăng ký</th>
                      <th className="px-4 py-3.5">Thú cưng</th>
                      <th className="px-4 py-3.5">Ngày gửi</th>
                      <th className="px-4 py-3.5">Lịch hẹn</th>
                      <th className="px-4 py-3.5">Trạng thái</th>
                      <th className="px-4 py-3.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {applications.map((app) => {
                      const isPriority = app.trangThai === 'CHO_DUYET';
                      return (
                      <tr
                        key={app.id}
                        className={`transition ${
                          isPriority
                            ? 'bg-amber-50/55 hover:bg-amber-50/85 font-semibold text-slate-900'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td
                          className={`px-4 py-3.5 whitespace-nowrap font-mono ${
                            isPriority
                              ? 'font-extrabold text-slate-950 shadow-[inset_3px_0_0_0_#f59e0b]'
                              : 'font-bold text-slate-700'
                          }`}
                          title={app.id}
                        >
                          {shortAppCode(app.id)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className={isPriority ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-800'}>{app.tenNguoiDung || app.nguoiNop}</div>
                          <div className={isPriority ? 'font-semibold text-slate-700' : 'text-slate-400'}>{app.soDienThoaiNguoiDung || app.soDienThoai}</div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className={`${isPriority ? 'font-bold' : 'font-semibold'} text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200`}>
                            {app.tenThuCung}
                          </span>
                        </td>
                        <td className={`px-4 py-3.5 whitespace-nowrap ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                          {formatDateTimeVN(app.ngayGui || app.ngayNop) || app.ngayNop || '—'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {app.ngayHen ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-[11px]">
                              <CalendarClock className="w-3 h-3" />
                              <span>{formatDateTimeVN(app.ngayHen)}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <StatusBadge status={app.trangThai} />
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Nút Khảo sát mở trang chi tiết hồ sơ nhận nuôi */}
                            <button
                              onClick={() => handleOpenSurvey(app)}
                              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 hover:border-emerald-600 rounded-lg font-semibold flex items-center gap-1.5 transition"
                              title="Xem chi tiết phiếu khảo sát và xử lý hồ sơ"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Khảo sát</span>
                            </button>

                            {/* Giữ lại chức năng Hẹn lịch / Đổi lịch cho đơn Đã duyệt */}
                            {app.trangThai === 'DA_DUYET' && !app.ngayHen && (
                              <button
                                onClick={() => handleOpenSchedule(app)}
                                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold flex items-center gap-1 transition text-[11px] shadow-xs"
                                title="Hẹn lịch nhận nuôi"
                              >
                                <CalendarClock className="w-3.5 h-3.5" />
                                <span>Hẹn lịch</span>
                              </button>
                            )}

                            {app.trangThai === 'DA_DUYET' && Boolean(app.ngayHen) && (
                              <button
                                onClick={() => handleOpenSchedule(app)}
                                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-semibold flex items-center gap-1 transition text-[11px]"
                                title="Đổi lịch hẹn"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>Đổi lịch</span>
                              </button>
                            )}

                            {isManager && app.trangThai === 'DA_DUYET' && !app.ngayHen && !app.phieuBanGiaoId && (
                              <button
                                onClick={() => handleOpenCancel(app)}
                                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 rounded-lg font-semibold flex items-center gap-1 transition text-[11px]"
                                title="Hủy đơn chưa lên lịch"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Hủy đơn</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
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
        </>
      ) : (
        /* =====================================================================
           II - VI. TRANG XEM CHI TIẾT PHIẾU KHẢO SÁT & HỒ SƠ NHẬN NUÔI
           Sắp xếp theo đúng 8 khu vực nghiệp vụ từ trên xuống dưới
           ===================================================================== */
        <div className="space-y-5">
          {/* Thanh tiêu đề & Điều hướng */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseDetailView}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Danh sách đơn</span>
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                    Chi Tiết Hồ Sơ & Phiếu Khảo Sát Nhận Nuôi
                  </h2>
                  <StatusBadge status={currentAppStatus} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mã đơn: <strong className="font-mono text-slate-700">{shortAppCode(selectedApp?.id)}</strong> ({selectedApp?.id})
                </p>
              </div>
            </div>

            {/* Bộ lọc Tab chuyển nhanh giữa các phần */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs">
              {[
                { key: 'ALL', label: 'Tất cả mục (1–8)' },
                { key: 'SURVEY', label: 'Đơn & Phiếu khảo sát' },
                { key: 'SCHEDULE_HANDOVER', label: 'Lịch hẹn & Bàn giao' },
                { key: 'REPORTS', label: `Báo cáo sau nhận nuôi (${postReports.length})` }
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setDetailTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                    detailTab === t.key
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {loadingSurvey ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
              <span className="text-sm font-medium text-slate-600">Đang tải thông tin hồ sơ và phiếu khảo sát...</span>
            </div>
          ) : (
            <div className="space-y-5 text-xs leading-relaxed">
              {/* =========================================================
                  1. THÔNG TIN ĐƠN ĐĂNG KÝ & 2. THÔNG TIN THÚ CƯNG
                  ========================================================= */}
              {(detailTab === 'ALL' || detailTab === 'SURVEY') && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* 1. THÔNG TIN ĐƠN ĐĂNG KÝ */}
                  <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                          <User className="w-4 h-4" />
                        </div>
                        <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">
                          1. Thông tin đơn đăng ký
                        </h3>
                      </div>
                      <StatusBadge status={currentAppStatus} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-600">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">Mã đơn đăng ký</span>
                        <strong className="text-slate-800 font-mono">{shortAppCode(selectedApp?.id)}</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">Ngày gửi đơn</span>
                        <strong className="text-slate-800">
                          {formatDateTimeVN(surveyDetail?.ngayGui || selectedApp?.ngayGui || selectedApp?.ngayNop) || selectedApp?.ngayNop || '—'}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">Người đăng ký</span>
                        <strong className="text-slate-800">
                          {surveyDetail?.nguoiDangKy?.hoTen || selectedApp?.tenNguoiDung || selectedApp?.nguoiNop || '—'}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                          <Phone className="w-3 h-3" /> Số điện thoại liên hệ
                        </span>
                        <strong className="text-slate-800">
                          {surveyDetail?.nguoiDangKy?.soDienThoai || selectedApp?.soDienThoaiNguoiDung || selectedApp?.soDienThoai || '—'}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                          <Mail className="w-3 h-3" /> Email liên hệ
                        </span>
                        <strong className="text-slate-800 break-all">
                          {surveyDetail?.nguoiDangKy?.email || selectedApp?.emailNguoiDung || selectedApp?.email || '—'}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                          <MapPin className="w-3 h-3" /> Địa chỉ cư trú
                        </span>
                        <strong className="text-slate-800">
                          {surveyDetail?.nguoiDangKy?.diaChi || selectedApp?.diaChiNguoiDung || selectedApp?.diaChi || '—'}
                        </strong>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                      <span className="text-emerald-800 font-bold block mb-1 text-[11px] uppercase tracking-wide">
                        Lý do đăng ký nhận nuôi:
                      </span>
                      <p className="text-slate-800 font-medium italic">
                        "{surveyDetail?.lyDoNhanNuoi || selectedApp?.lyDo || 'Mong muốn mang lại mái ấm yêu thương cho thú cưng.'}"
                      </p>
                    </div>

                    {/* THỐNG KÊ THÚ CƯNG ĐÃ NHẬN NUÔI, BÁO CÁO & SỐ SAO CỦA NGƯỜI GỬI ĐƠN */}
                    <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-amber-950 font-extrabold text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>Lịch sử nhận nuôi, Báo cáo & Số sao của người gửi đơn</span>
                        </span>
                        {applicantReportStats.avgStars != null ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            <span>{applicantReportStats.avgStars} / 5.0 sao ({applicantReportStats.evaluatedCount} đánh giá)</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200 font-semibold text-[11px]">
                            Chưa có điểm sao đánh giá
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div className="p-2 rounded-lg bg-white border border-amber-100">
                          <span className="text-slate-400 block">Thú cưng đã nhận nuôi</span>
                          <strong className="text-slate-800 text-xs">{applicantReportStats.totalAdoptedPets} thú cưng</strong>
                        </div>
                        <div className="p-2 rounded-lg bg-white border border-amber-100">
                          <span className="text-slate-400 block">Báo cáo đã nộp</span>
                          <strong className="text-emerald-700 text-xs">
                            {applicantReportStats.totalSubmitted} / {applicantReportStats.totalPeriods} kỳ
                          </strong>
                        </div>
                        <div className="p-2 rounded-lg bg-white border border-amber-100">
                          <span className="text-slate-400 block">Số sao trung bình</span>
                          <strong className="text-amber-700 text-xs">
                            {applicantReportStats.avgStars != null ? `${applicantReportStats.avgStars} / 5 sao` : '—'}
                          </strong>
                        </div>
                      </div>

                      {applicantPetGroups.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {applicantPetGroups.map((g) => (
                              <span
                                key={g.key}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-200 text-slate-700 font-semibold text-[11px]"
                              >
                                <PawPrint className="w-3 h-3 text-emerald-600" />
                                <span>{g.tenThuCung}</span>
                                <span className="text-slate-400">({g.submittedCount}/3 kỳ)</span>
                                {g.avgPetStars != null && (
                                  <span className="text-amber-600 font-bold inline-flex items-center gap-0.5">
                                    • <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" /> {g.avgPetStars}
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setDetailTab('REPORTS')}
                            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 underline"
                          >
                            Xem chi tiết các báo cáo →
                          </button>
                        </div>
                      )}
                    </div>

                    {(surveyDetail?.ngayDuyet || surveyDetail?.tenNguoiDuyet || surveyDetail?.lyDoHuy || selectedApp?.lyDoHuy) && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-slate-600">
                        {surveyDetail?.tenNguoiDuyet && (
                          <div>Người xử lý: <strong className="text-slate-800">{surveyDetail.tenNguoiDuyet}</strong></div>
                        )}
                        {surveyDetail?.ngayDuyet && (
                          <div>Thời gian xử lý: <strong className="text-slate-800">{formatDateTimeVN(surveyDetail.ngayDuyet)}</strong></div>
                        )}
                        {(surveyDetail?.lyDoHuy || selectedApp?.lyDoHuy) && (
                          <div>
                            {currentAppStatus === 'DA_HUY'
                              ? 'Lý do hủy:'
                              : currentAppStatus === 'TU_CHOI'
                                ? 'Lý do từ chối:'
                                : 'Lý do / Ghi chú xử lý:'}{' '}
                            <strong className="text-slate-800">{surveyDetail?.lyDoHuy || selectedApp?.lyDoHuy}</strong>
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  {/* 2. THÔNG TIN THÚ CƯNG */}
                  <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                          <PawPrint className="w-4 h-4" />
                        </div>
                        <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">
                          2. Thông tin thú cưng đăng ký nhận nuôi
                        </h3>
                      </div>
                      <StatusBadge status={surveyDetail?.thuCung?.trangThai || 'DANG_CHO_NHAN_NUOI'} />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                      {(surveyDetail?.thuCung?.hinhAnh || selectedApp?.hinhAnhThuCung) ? (
                        <img
                          src={surveyDetail?.thuCung?.hinhAnh || selectedApp?.hinhAnhThuCung}
                          alt={surveyDetail?.thuCung?.tenThuCung || selectedApp?.tenThuCung}
                          onClick={() => setPreviewImage({
                            url: surveyDetail?.thuCung?.hinhAnh || selectedApp?.hinhAnhThuCung,
                            question: `Thú cưng: ${surveyDetail?.thuCung?.tenThuCung || selectedApp?.tenThuCung}`
                          })}
                          className="w-24 h-24 rounded-xl object-cover border border-slate-200 flex-shrink-0 cursor-pointer hover:opacity-90 transition"
                          title="Nhấn để xem ảnh lớn"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0 text-emerald-600">
                          <PawPrint className="w-9 h-9" />
                        </div>
                      )}
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <h4 className="font-extrabold text-base text-slate-800">
                          {surveyDetail?.thuCung?.tenThuCung || selectedApp?.tenThuCung || 'Thú cưng'}
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold">
                            Loài: {surveyDetail?.thuCung?.loai || selectedApp?.loaiThuCung || '—'}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md bg-blue-50 border border-blue-100 text-blue-700 font-semibold">
                            Giới tính: {formatGioiTinh(surveyDetail?.thuCung?.gioiTinh || selectedApp?.gioiTinhThuCung)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-100 text-amber-700 font-semibold">
                            Nhóm tuổi: {formatNhomTuoi(surveyDetail?.thuCung?.nhomTuoi || selectedApp?.nhomTuoiThuCung)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">
                          Mã thú cưng: {surveyDetail?.thuCung?.id || selectedApp?.thuCungId || '—'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-600">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">Cân nặng</span>
                        <strong className="text-slate-800">
                          {(surveyDetail?.thuCung?.canNang ?? selectedApp?.canNangThuCung)
                            ? `${surveyDetail?.thuCung?.canNang ?? selectedApp?.canNangThuCung} kg`
                            : '—'}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">Nguồn tiếp nhận</span>
                        <strong className="text-slate-800">Trung tâm cứu trợ</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[11px]">Địa điểm cứu hộ</span>
                        <strong className="text-slate-800">
                          {surveyDetail?.thuCung?.diaChiCuuHo || 'Đà Nẵng'}
                        </strong>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* =========================================================
                  3. NỘI DUNG PHIẾU KHẢO SÁT & TOÀN BỘ CÂU TRẢ LỜI
                  ========================================================= */}
              {(detailTab === 'ALL' || detailTab === 'SURVEY') && (
                <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">
                          3. Nội dung phiếu khảo sát nhận nuôi
                        </h3>
                      </div>
                    </div>
                    {surveyDetail?.ngayHoanThanh && (
                      <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg font-medium">
                        Hoàn thành khảo sát: <strong>{formatDateTimeVN(surveyDetail.ngayHoanThanh)}</strong>
                      </span>
                    )}
                  </div>

                  {(() => {
                    const surveyList = surveyDetail?.cauHoiTraLoiList || surveyDetail?.danhSachKhaoSat || [];
                    if (!surveyDetail?.coPhieuKhaoSat || surveyList.length === 0) {
                      return (
                        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2.5">
                          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                          <span>Hồ sơ này chưa có dữ liệu câu trả lời khảo sát đính kèm.</span>
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {surveyList.map((item, idx) => {
                          const hasTextAnswer = item.cauTraLoi && item.cauTraLoi.trim() !== '' && item.cauTraLoi !== 'Chưa trả lời';
                          const hasImageAnswer = Boolean(item.duongDanAnh && item.duongDanAnh.trim() !== '');
                          return (
                            <div
                              key={item.cauHoiId || idx}
                              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-col justify-between space-y-2.5"
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-bold text-slate-800 text-xs leading-snug">
                                    <span className="text-emerald-700 font-extrabold mr-1.5">Câu {idx + 1}:</span>
                                    {item.noiDungCauHoi}
                                  </span>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    {item.batBuocMinhChung && (
                                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                                        <Camera className="w-3 h-3" /> Minh chứng
                                      </span>
                                    )}
                                    {item.batBuoc && (
                                      <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                        Bắt buộc
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div>
                                  {hasTextAnswer ? (
                                    <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 text-slate-800 font-medium text-xs whitespace-pre-line">
                                      {item.cauTraLoi}
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                                      Chưa trả lời văn bản
                                    </span>
                                  )}
                                </div>
                              </div>

                              {hasImageAnswer && (
                                <div className="pt-1">
                                  <span className="text-[11px] text-slate-500 font-medium block mb-1">
                                    Hình ảnh minh chứng (nhấn để xem kích thước lớn):
                                  </span>
                                  <div
                                    onClick={() => setPreviewImage({
                                      url: item.duongDanAnh,
                                      question: `Câu ${idx + 1}: ${item.noiDungCauHoi}`
                                    })}
                                    className="relative group inline-block rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs cursor-pointer"
                                    title="Nhấn để phóng to ảnh minh chứng"
                                  >
                                    <img
                                      src={item.duongDanAnh}
                                      alt={`Ảnh minh chứng câu ${idx + 1}`}
                                      className="h-36 w-auto max-w-full object-cover group-hover:scale-105 transition-transform duration-200"
                                    />
                                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <span className="px-2.5 py-1 rounded-lg bg-white/95 text-slate-800 font-bold text-[11px] flex items-center gap-1 shadow">
                                        <ZoomIn className="w-3.5 h-3.5 text-emerald-600" /> Xem kích thước lớn
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </section>
              )}

              {/* =========================================================
                  4. KHU VỰC QUYẾT ĐỊNH PHÊ DUYỆT / TỪ CHỐI
                  (Chỉ hiển thị khi đơn đang ở trạng thái chờ xử lý)
                  ========================================================= */}
              {isPendingDecision && (
                <section className="bg-amber-50/70 rounded-2xl border-2 border-amber-200 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-amber-700" />
                      <h3 className="font-extrabold text-amber-950 uppercase tracking-wider text-xs">
                        4. Quyết định xét duyệt hồ sơ nhận nuôi
                      </h3>
                    </div>
                    <p className="text-xs text-amber-900">
                      Sau khi kiểm tra đầy đủ thông tin người đăng ký và phiếu khảo sát, vui lòng chọn <strong>Phê duyệt</strong> hoặc <strong>Từ chối</strong> đơn đăng ký này.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleOpenReject}
                      className="px-4 py-2.5 bg-white hover:bg-red-50 text-red-700 border border-red-300 font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Từ chối</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleOpenApproveConfirm}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Phê duyệt</span>
                    </button>
                  </div>
                </section>
              )}

              {/* =========================================================
                  5. LỊCH HẸN NHẬN NUÔI & 6. THÔNG TIN BÀN GIAO THỰC TẾ
                  ========================================================= */}
              {(detailTab === 'ALL' || detailTab === 'SCHEDULE_HANDOVER') && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* 5. LỊCH HẸN NHẬN NUÔI */}
                  <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                          <CalendarClock className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">
                            5. Lịch hẹn nhận nuôi
                          </h3>
                        </div>
                      </div>

                      {isApprovedForSchedule && (
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenSchedule(selectedApp)}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>{currentNgayHen ? 'Thay đổi lịch hẹn' : 'Tạo lịch hẹn'}</span>
                          </button>
                          {isManager && !currentNgayHen && !surveyDetail?.phieuBanGiaoId && !selectedApp?.phieuBanGiaoId && (
                            <button
                              type="button"
                              onClick={() => handleOpenCancel(selectedApp)}
                              className="px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Hủy đơn</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {!isApprovedForSchedule && !isHandedOver ? (
                      <div className="space-y-2.5">
                        <div className={`p-4 rounded-xl border flex items-center gap-2.5 ${
                          currentAppStatus === 'DA_HUY'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}>
                          <AlertCircle className={`w-4 h-4 flex-shrink-0 ${currentAppStatus === 'DA_HUY' ? 'text-rose-500' : 'text-slate-400'}`} />
                          <span>
                            {currentAppStatus === 'DA_HUY'
                              ? (!(surveyDetail?.tenNguoiDuyet || selectedApp?.tenNguoiDuyet)
                                ? 'Đơn đăng ký đã được người đăng ký tự hủy trước khi duyệt.'
                                : 'Đơn đăng ký và lịch hẹn bàn giao đã bị hủy. Bài đăng nhận nuôi đã được mở lại.')
                              : currentAppStatus === 'TU_CHOI'
                                ? 'Đơn đăng ký đã bị từ chối, không thể tạo lịch hẹn nhận nuôi.'
                                : 'Đơn đăng ký chưa được phê duyệt. Chỉ có thể tạo lịch hẹn sau khi đơn đã được phê duyệt.'}
                          </span>
                        </div>
                        {currentAppStatus === 'DA_HUY' && (surveyDetail?.lyDoHuy || selectedApp?.lyDoHuy) && (
                          <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 text-rose-900">
                            <span className="font-bold block text-[11px] mb-0.5">Lý do hủy đơn:</span>
                            <p className="text-xs">{surveyDetail?.lyDoHuy || selectedApp?.lyDoHuy}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-slate-400 block text-[11px]">Ngày hẹn</span>
                            <strong className="text-slate-800 text-sm">{henDateText}</strong>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-slate-400 block text-[11px]">Giờ hẹn</span>
                            <strong className="text-slate-800 text-sm">{henTimeText}</strong>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-slate-400 block text-[11px]">Trạng thái lịch hẹn</span>
                            {isHandedOver ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Đã hoàn tất bàn giao
                              </span>
                            ) : currentNgayHen ? (
                              <span className="inline-flex items-center gap-1 text-indigo-700 font-bold">
                                <Clock className="w-3.5 h-3.5" /> Đã hẹn lịch (Chờ bàn giao)
                              </span>
                            ) : (
                              <span className="text-amber-700 font-bold">Chưa đặt lịch hẹn</span>
                            )}
                          </div>
                        </div>

                        {currentGhiChuHen && (
                          <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 text-slate-700">
                            <span className="text-indigo-800 font-bold block text-[11px] mb-0.5">
                              Thông tin / Ghi chú lịch hẹn:
                            </span>
                            <p>{currentGhiChuHen}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  {/* 6. THÔNG TIN BÀN GIAO THỰC TẾ */}
                  <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                          <Handshake className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">
                            6. Thông tin bàn giao thực tế
                          </h3>
                        </div>
                      </div>
                      {isHandedOver ? (
                        <StatusBadge status="DA_BAN_GIAO" label="Đã bàn giao thực tế" />
                      ) : (currentAppStatus === 'DA_HUY' || surveyDetail?.trangThaiBanGiao === 'DA_HUY') ? (
                        <StatusBadge status="DA_HUY" label="Đã hủy" />
                      ) : (
                        <StatusBadge status="CHO_BAN_GIAO" label="Chưa bàn giao thực tế" />
                      )}
                    </div>

                    {!isHandedOver ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        <span>Hồ sơ này hiện chưa thực hiện bàn giao thú cưng thực tế.</span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                            <span className="text-emerald-800 block text-[11px] font-semibold">Thời gian bàn giao thực tế</span>
                            <strong className="text-emerald-950 text-sm">
                              {formatDateTimeVN(surveyDetail?.ngayBanGiaoThucTe || selectedApp?.ngayBanGiaoThucTe) || 'Đã xác nhận bàn giao'}
                            </strong>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-slate-400 block text-[11px]">Nhân sự bàn giao</span>
                            <strong className="text-slate-800 text-sm">
                              {surveyDetail?.tenNguoiBanGiao || 'Trung tâm cứu trợ PetUp'}
                            </strong>
                          </div>
                        </div>

                        {surveyDetail?.ghiChuBanGiao && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700">
                            <span className="text-slate-500 font-bold block text-[11px] mb-0.5">
                              Ghi chú khi bàn giao:
                            </span>
                            <p>{surveyDetail.ghiChuBanGiao}</p>
                          </div>
                        )}

                        {surveyDetail?.duongDanAnhBanGiao && (
                          <div>
                            <span className="text-[11px] text-slate-500 font-medium block mb-1">
                              Hình ảnh biên bản / minh chứng bàn giao thực tế:
                            </span>
                            <div
                              onClick={() => setPreviewImage({
                                url: surveyDetail.duongDanAnhBanGiao,
                                question: `Ảnh bàn giao thực tế thú cưng ${surveyDetail?.thuCung?.tenThuCung || selectedApp?.tenThuCung}`
                              })}
                              className="relative group inline-block rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs cursor-pointer"
                            >
                              <img
                                src={surveyDetail.duongDanAnhBanGiao}
                                alt="Ảnh bàn giao thực tế"
                                className="h-36 w-auto object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="px-2.5 py-1 rounded-lg bg-white/95 text-slate-800 font-bold text-[11px] flex items-center gap-1 shadow">
                                  <ZoomIn className="w-3.5 h-3.5 text-emerald-600" /> Xem kích thước lớn
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* =========================================================
                  7 & 8. THÚ CƯNG ĐÃ NHẬN NUÔI, BÁO CÁO SAU NHẬN NUÔI (3 KỲ)
                  & SỐ SAO ĐÁNH GIÁ CỦA NGƯỜI GỬI ĐƠN ĐĂNG KÝ NHẬN NUÔI
                  ========================================================= */}
              {(detailTab === 'ALL' || detailTab === 'REPORTS') && (
                <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                        <CalendarHeart className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">
                          7 & 8. Thú cưng đã nhận nuôi, Báo cáo sau nhận nuôi (3 kỳ) & Số sao đánh giá của người gửi đơn
                        </h3>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs">
                        Thú cưng đã nhận nuôi: {applicantReportStats.totalAdoptedPets}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs">
                        Đã nộp: {applicantReportStats.totalSubmitted} / {applicantReportStats.totalPeriods} kỳ
                      </span>
                      {applicantReportStats.avgStars != null && (
                        <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-extrabold text-xs inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>Trung bình: {applicantReportStats.avgStars} / 5 sao</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {loadingReports ? (
                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500">
                      <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                      <span>Đang tải danh sách thú cưng và báo cáo sau nhận nuôi của người gửi đơn...</span>
                    </div>
                  ) : applicantPetGroups.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>
                        Người gửi đơn này hiện chưa có thú cưng nào đã bàn giao thực tế hoặc chưa phát sinh kỳ báo cáo sau nhận nuôi.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {applicantPetGroups.map((petGroup) => (
                        <details
                          key={petGroup.key}
                          className="group rounded-2xl border border-emerald-200/80 bg-emerald-50/15 overflow-hidden"
                        >
                          {/* THẺ THÚ CƯNG CHA (BẤM ĐỂ MỞ RA / ĐÓNG VÀO 3 LẦN BÁO CÁO PHÍA DƯỚI) */}
                          <summary className="cursor-pointer list-none p-4 bg-emerald-50/60 hover:bg-emerald-50 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-3 select-none transition">
                            <div className="flex items-center gap-3">
                              <img
                                src={petGroup.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                alt={petGroup.tenThuCung}
                                className="w-12 h-12 rounded-xl object-cover border border-emerald-200 bg-white flex-shrink-0"
                              />
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                                      petGroup.isCurrentAppPet
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                    }`}
                                  >
                                    {petGroup.isCurrentAppPet ? 'Thú cưng của đơn này' : 'Thú cưng đã nhận nuôi trước đó'}
                                  </span>
                                  <h4 className="font-extrabold text-slate-900 text-sm">
                                    {petGroup.tenThuCung}
                                  </h4>
                                  {petGroup.loaiThuCung && (
                                    <span className="text-slate-500 text-xs">
                                      ({petGroup.loaiThuCung}{petGroup.gioiTinhThuCung ? ` • ${petGroup.gioiTinhThuCung}` : ''})
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600 mt-0.5">
                                  Mã hồ sơ: <strong className="font-mono">{shortAppCode(petGroup.hoSoNhanNuoiId)}</strong>
                                  {' • '}Người nhận nuôi: <strong>{surveyDetail?.nguoiDangKy?.hoTen || selectedApp?.tenNguoiDung || selectedApp?.nguoiNop}</strong>
                                  {' • '}Bàn giao: <strong>{formatDateTimeVN(petGroup.ngayBanGiaoThucTe) || 'Đã bàn giao'}</strong>
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {petGroup.avgPetStars != null && (
                                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-extrabold text-xs inline-flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                  <span>{petGroup.avgPetStars} / 5 sao</span>
                                </span>
                              )}
                              <span className="px-2.5 py-1 rounded-full bg-white text-emerald-800 border border-emerald-200 font-bold text-xs">
                                Đã nộp: {petGroup.submittedCount} / 3 lần
                              </span>
                              <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1">
                                <span>3 lần báo cáo</span>
                                <span className="transition-transform group-open:rotate-180">⌄</span>
                              </span>
                            </div>
                          </summary>

                          {/* 3 LẦN BÁO CÁO NHỎ HƠN PHÍA DƯỚI CỦA THÚ CƯNG NÀY */}
                          <div className="p-4 space-y-3 bg-white">
                            {petGroup.periods.map((report, index) => {
                          const lan = report.lanBaoCao || index + 1;
                          const submittedAt = report.ngayNop || report.ngayBaoCao || null;
                          const reportStatus = submittedAt ? 'DA_NOP' : (report.trangThai || 'CHUA_DEN_HAN');
                          const isSubmitted = reportStatus === 'DA_NOP' || Boolean(submittedAt);

                          const latestEval = Array.isArray(report.danhGias) && report.danhGias.length > 0
                            ? report.danhGias[report.danhGias.length - 1]
                            : null;
                          const isEvaluated = Boolean(
                            report.daDanhGia ||
                            report.trangThaiXuLy === 'DA_DANH_GIA' ||
                            latestEval ||
                            report.soSaoDanhGia != null
                          );
                          const savedStars = report.soSaoDanhGia ?? latestEval?.soSao ?? null;
                          const savedComment = report.nhanXetTrungTam ?? latestEval?.nhanXet ?? '';
                          const savedEvaluator = report.tenNguoiDanhGia ?? latestEval?.tenNguoiNhanXet ?? '';
                          const savedEvalDate = report.ngayDanhGia ?? latestEval?.ngayDanhGia ?? null;

                          const draft = reportDrafts[report.id] || {
                            soSao: savedStars || 5,
                            nhanXet: savedComment || '',
                            saving: false
                          };

                          return (
                            <details
                              key={report.id}
                              className="group/period ml-0 sm:ml-4 rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden shadow-2xs"
                            >
                              {/* Tiêu đề từng kỳ báo cáo nhỏ (bấm mở ra / đóng vào) */}
                              <summary className="cursor-pointer list-none px-4 py-2.5 bg-white hover:bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 select-none transition">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white font-extrabold text-[11px]">
                                    Lần báo cáo {lan} / 3 (+{lan * 30} ngày)
                                  </span>
                                  <span className="text-slate-600 font-medium text-xs">
                                    Hạn: <strong className="text-slate-800">{formatDateTimeVN(report.hanBaoCao) || '—'}</strong>
                                  </span>
                                  <span className="text-slate-600 font-medium text-xs">
                                    Ngày gửi: <strong className="text-slate-800">{isSubmitted ? (formatDateTimeVN(submittedAt) || 'Đã gửi') : 'Chưa gửi'}</strong>
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <StatusBadge status={reportStatus} />
                                  {isSubmitted && (
                                    isEvaluated ? (
                                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Đã đánh giá ({savedStars}/5 sao)
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px] inline-flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Chờ Quản lý đánh giá
                                      </span>
                                    )
                                  )}
                                  <span className="text-xs text-slate-400 font-bold px-1 transition-transform group-open/period:rotate-180">
                                    ⌄
                                  </span>
                                </div>
                              </summary>

                            {/* Nội dung báo cáo & Khu vực đánh giá riêng của kỳ này */}
                            {!isSubmitted ? (
                              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/80 text-slate-600">
                                <div className="flex items-start gap-2.5">
                                  <Clock className={`w-4 h-4 mt-0.5 flex-shrink-0 ${reportStatus === 'QUA_HAN' ? 'text-rose-500' : reportStatus === 'DEN_HAN' ? 'text-amber-500' : 'text-slate-400'}`} />
                                  <div>
                                    <p className="font-bold text-slate-800">
                                      Người nhận nuôi chưa nộp báo cáo cho Lần {lan}
                                    </p>
                                    <p className="text-slate-500 text-[11px] mt-0.5">
                                      Hạn nộp kỳ {lan}: <strong>{formatDateTimeVN(report.hanBaoCao) || '—'}</strong> • Trạng thái hiện tại: <strong>{reportStatus}</strong>. Khu vực nội dung, hình ảnh và đánh giá của Quản lý sẽ mở ngay khi người nhận nuôi gửi báo cáo kỳ này.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                                {/* Cột trái (7/12): Thông tin tình trạng thú cưng và hình ảnh minh chứng */}
                                <div className="lg:col-span-7 space-y-3">
                                  {(() => {
                                    const isDeceasedRep = report.tinhTrangSucKhoe === 'QUA_DOI';
                                    const healthLabelMap = {
                                      KHOE_MANH: 'Khỏe mạnh',
                                      ON_DINH: 'Ổn định',
                                      CAN_THEO_DOI: 'Cần theo dõi',
                                      QUA_DOI: 'Qua đời'
                                    };
                                    const healthLabel = healthLabelMap[report.tinhTrangSucKhoe] || report.tinhTrangSucKhoe || '—';
                                    const healthColorCls =
                                      report.tinhTrangSucKhoe === 'QUA_DOI'
                                        ? 'text-rose-700'
                                        : report.tinhTrangSucKhoe === 'CAN_THEO_DOI'
                                          ? 'text-amber-700'
                                          : report.tinhTrangSucKhoe === 'ON_DINH'
                                            ? 'text-sky-700'
                                            : 'text-emerald-700';
                                    const repImgs = Array.isArray(report.hinhAnhs) && report.hinhAnhs.length > 0
                                      ? report.hinhAnhs.filter(Boolean)
                                      : (report.hinhAnh ? [report.hinhAnh] : []);
                                    return (
                                      <>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                          <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                                            <span className="text-slate-400 block text-[11px]">Tình trạng sức khỏe</span>
                                            <strong className={healthColorCls}>
                                              {healthLabel}
                                            </strong>
                                          </div>
                                          {isDeceasedRep ? (
                                            <div className="p-2.5 rounded-xl bg-rose-50/50 border border-rose-200/80 sm:col-span-2">
                                              <span className="text-rose-500 block text-[11px]">Ngày thú cưng mất</span>
                                              <strong className="text-rose-800">
                                                {report.ngayThuCungMat
                                                  ? String(report.ngayThuCungMat).slice(0, 10).split('-').reverse().join('/')
                                                  : '—'}
                                              </strong>
                                            </div>
                                          ) : (
                                            <>
                                              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                                                <span className="text-slate-400 block text-[11px]">Cân nặng</span>
                                                <strong className="text-slate-800">
                                                  {report.canNang != null ? `${report.canNang} kg` : '—'}
                                                </strong>
                                              </div>
                                              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                                                <span className="text-slate-400 block text-[11px]">Tình trạng ăn uống</span>
                                                <strong className="text-slate-800">{report.tinhTrangAnUong || '—'}</strong>
                                              </div>
                                              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                                                <span className="text-slate-400 block text-[11px]">Tình trạng sinh hoạt</span>
                                                <strong className="text-slate-800">{report.tinhTrangSinhHoat || '—'}</strong>
                                              </div>
                                              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 sm:col-span-2">
                                                <span className="text-slate-400 block text-[11px]">Tình trạng bệnh lý</span>
                                                <strong className="text-slate-800">{report.tinhTrangBenhLy || 'Không có'}</strong>
                                              </div>
                                            </>
                                          )}
                                        </div>

                                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1">
                                          <span className="text-slate-500 font-bold block text-[11px]">
                                            {isDeceasedRep
                                              ? 'Nguyên nhân thú cưng mất:'
                                              : 'Nội dung báo cáo tình trạng & chăm sóc thú cưng:'}
                                          </span>
                                          <p className="text-slate-800 font-medium whitespace-pre-line">
                                            {isDeceasedRep
                                              ? (report.nguyenNhanMat || '—')
                                              : (report.noiDungChamSoc || healthLabel)}
                                          </p>
                                          {report.ghiChu && (
                                            <p className="text-slate-500 pt-1 border-t border-slate-100">
                                              Ghi chú thêm: <em>{report.ghiChu}</em>
                                            </p>
                                          )}
                                        </div>

                                        {repImgs.length > 0 && (
                                          <div>
                                            <span className="text-[11px] text-slate-500 font-medium block mb-1.5">
                                              Hình ảnh báo cáo Lần {lan} ({repImgs.length} ảnh — nhấn để xem kích thước lớn):
                                            </span>
                                            <div className="flex flex-wrap gap-2">
                                              {repImgs.map((imgUrl, imgIdx) => (
                                                <div
                                                  key={`${imgUrl}-${imgIdx}`}
                                                  onClick={() => setPreviewImage({
                                                    url: imgUrl,
                                                    question: `Báo cáo Lần ${lan} — Ảnh ${imgIdx + 1}/${repImgs.length} (${formatDateTimeVN(report.ngayNop || report.ngayBaoCao)})`
                                                  })}
                                                  className="relative group inline-block rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs cursor-pointer"
                                                >
                                                  <img
                                                    src={imgUrl}
                                                    alt={`Ảnh báo cáo lần ${lan} - ${imgIdx + 1}`}
                                                    className="h-28 w-28 object-cover group-hover:scale-105 transition-transform duration-200"
                                                  />
                                                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                    <ZoomIn className="w-4 h-4 text-white" />
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>

                                {/* Cột phải (5/12): Khu vực Đánh giá riêng của Quản lý cho đợt báo cáo này */}
                                <div className="lg:col-span-5 p-4 rounded-xl bg-white border border-emerald-200/80 flex flex-col justify-between space-y-3">
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                      <span className="font-extrabold text-emerald-900 text-xs uppercase tracking-wide">
                                        Đánh giá Lần {lan} của Quản lý
                                      </span>
                                      {isEvaluated && savedStars != null && (
                                        <span className="inline-flex items-center gap-1 text-amber-500 font-extrabold text-xs">
                                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                          {savedStars} / 5 sao
                                        </span>
                                      )}
                                    </div>

                                    {/* Hiển thị đánh giá đã lưu trong Database nếu có */}
                                    {isEvaluated && (
                                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-1">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[11px] font-bold text-emerald-900">
                                            Kết quả đã lưu: {savedStars} / 5 sao
                                          </span>
                                          {savedEvalDate && (
                                            <span className="text-[10px] text-slate-500">
                                              {formatDateTimeVN(savedEvalDate)}
                                            </span>
                                          )}
                                        </div>
                                        {savedComment && (
                                          <p className="text-slate-700 text-xs">
                                            Nhận xét: <strong>{savedComment}</strong>
                                          </p>
                                        )}
                                        {savedEvaluator && (
                                          <p className="text-[11px] text-slate-500">
                                            Người đánh giá: {savedEvaluator}
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    {/* Chọn số sao từ 1 đến 5 sao */}
                                    <div>
                                      <label className="font-bold text-slate-700 block mb-1">
                                        Chấm điểm mức độ chăm sóc (1 – 5 sao):
                                      </label>
                                      <div className="flex items-center gap-1.5">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                          <button
                                            key={star}
                                            type="button"
                                            onClick={() => handleReportDraftChange(report.id, 'soSao', star)}
                                            className="p-1.5 rounded-lg hover:bg-amber-50 transition"
                                            title={`${star} sao`}
                                          >
                                            <Star
                                              className={`w-5 h-5 transition ${
                                                star <= Number(draft.soSao || 5)
                                                  ? 'fill-amber-400 text-amber-500'
                                                  : 'text-slate-300'
                                              }`}
                                            />
                                          </button>
                                        ))}
                                        <span className="ml-2 font-extrabold text-emerald-800 text-xs">
                                          {draft.soSao || 5} / 5 sao
                                        </span>
                                      </div>
                                    </div>

                                    {/* Nhập nhận xét đánh giá */}
                                    <div>
                                      <label className="font-bold text-slate-700 block mb-1">
                                        Nhận xét đánh giá của Quản lý:
                                      </label>
                                      <textarea
                                        rows="2"
                                        value={draft.nhanXet}
                                        onChange={(e) => handleReportDraftChange(report.id, 'nhanXet', e.target.value)}
                                        placeholder="Nhập nhận xét về tình trạng chăm sóc thú cưng ở kỳ báo cáo này..."
                                        className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex justify-end pt-2 border-t border-slate-100">
                                    <button
                                      type="button"
                                      disabled={draft.saving}
                                      onClick={() => handleSaveReportEvaluation(report)}
                                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition disabled:opacity-50"
                                    >
                                      {draft.saving
                                        ? 'Đang lưu...'
                                        : isEvaluated
                                          ? 'Cập nhật đánh giá'
                                          : 'Lưu đánh giá'}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </details>
                        );
                      })}
                          </div>
                        </details>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL XÁC NHẬN PHÊ DUYỆT ĐƠN NHẬN NUÔI */}
      {selectedApp && (
        <Modal
          isOpen={isApproveConfirmOpen}
          onClose={() => setIsApproveConfirmOpen(false)}
          title="Xác Nhận Phê Duyệt Đơn Nhận Nuôi"
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
              <p className="font-bold text-sm">
                Xác nhận phê duyệt hồ sơ đăng ký nhận nuôi {shortAppCode(selectedApp.id)}?
              </p>
              <p>
                Người đăng ký: <strong>{surveyDetail?.nguoiDangKy?.hoTen || selectedApp.tenNguoiDung || selectedApp.nguoiNop}</strong>
              </p>
              <p>
                Thú cưng: <strong>{surveyDetail?.thuCung?.tenThuCung || selectedApp.tenThuCung}</strong>
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsApproveConfirmOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmApprove}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs transition disabled:opacity-50"
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận phê duyệt'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL XÁC NHẬN TỪ CHỐI HỒ SƠ */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Xác Nhận Từ Chối Đơn Nhận Nuôi"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900">
            Bạn đang thực hiện từ chối đơn đăng ký nhận nuôi của <strong>{surveyDetail?.nguoiDangKy?.hoTen || selectedApp?.tenNguoiDung || selectedApp?.nguoiNop}</strong> đối với thú cưng <strong>{surveyDetail?.thuCung?.tenThuCung || selectedApp?.tenThuCung}</strong>.
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Lý do từ chối *
            </label>
            <textarea
              rows="3"
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Nhập lý do từ chối đơn đăng ký nhận nuôi..."
              className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRejectModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={submitting || !rejectReason.trim()}
              onClick={handleConfirmReject}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận từ chối'}
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL HỦY ĐƠN ĐÃ DUYỆT / ĐÃ HẸN LỊCH */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Hủy Đơn Đăng Ký Nhận Nuôi"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
            <p className="font-bold">
              Bạn đang hủy đơn nhận nuôi {shortAppCode((cancelTargetApp || selectedApp)?.id)} của{' '}
              <strong>{(cancelTargetApp || selectedApp)?.tenNguoiDung || surveyDetail?.nguoiDangKy?.hoTen || 'Người đăng ký'}</strong>{' '}
              đối với thú cưng <strong>{(cancelTargetApp || selectedApp)?.tenThuCung || surveyDetail?.thuCung?.tenThuCung}</strong>.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Lý do hủy *
            </label>
            <textarea
              rows="3"
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy đơn nhận nuôi"
              className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={submitting || !cancelReason.trim()}
              onClick={handleConfirmCancel}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận hủy đơn'}
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL HẸN LỊCH / ĐIỀU CHỈNH LỊCH HẸN */}
      {selectedApp && (
        <Modal
          isOpen={isScheduleModalOpen}
          onClose={() => setIsScheduleModalOpen(false)}
          title={
            currentNgayHen || selectedApp.trangThaiBanGiao === 'CHO_BAN_GIAO'
              ? 'Thay Đổi Lịch Hẹn Nhận Nuôi'
              : 'Tạo Lịch Hẹn Nhận Nuôi'
          }
          size="md"
        >
          <form onSubmit={handleSubmitSchedule} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{surveyDetail?.nguoiDangKy?.hoTen || selectedApp.tenNguoiDung || selectedApp.nguoiNop}</span>
                </div>
                <p className="text-slate-500">
                  {surveyDetail?.nguoiDangKy?.soDienThoai || selectedApp.soDienThoaiNguoiDung || selectedApp.soDienThoai}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 flex items-center gap-2.5">
                {(surveyDetail?.thuCung?.hinhAnh || selectedApp.hinhAnhThuCung) ? (
                  <img
                    src={surveyDetail?.thuCung?.hinhAnh || selectedApp.hinhAnhThuCung}
                    alt={selectedApp.tenThuCung}
                    className="w-10 h-10 rounded-lg object-cover border border-emerald-200 flex-shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <PawPrint className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <h4 className="font-extrabold text-emerald-950">
                    {surveyDetail?.thuCung?.tenThuCung || selectedApp.tenThuCung}
                  </h4>
                  <p className="text-slate-500 text-[11px]">
                    {surveyDetail?.thuCung?.loai || selectedApp.loaiThuCung || 'Thú cưng'} • {formatGioiTinh(surveyDetail?.thuCung?.gioiTinh || selectedApp.gioiTinhThuCung)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Ngày hẹn *</label>
                <input
                  type="date"
                  required
                  value={scheduleForm.ngayHenDate}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, ngayHenDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Giờ hẹn *</label>
                <input
                  type="time"
                  required
                  value={scheduleForm.ngayHenTime}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, ngayHenTime: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Ghi chú lịch hẹn</label>
              <textarea
                rows="2"
                value={scheduleForm.ghiChuHen}
                onChange={(e) => setScheduleForm({ ...scheduleForm, ghiChuHen: e.target.value })}
                placeholder="Ghi chú địa điểm, giấy tờ cần mang theo khi đến nhận thú cưng..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-xs transition disabled:opacity-50"
              >
                {submitting ? 'Đang lưu...' : 'Lưu lịch hẹn'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL PHÓNG TO ẢNH MINH CHỨNG / ẢNH BÁO CÁO */}
      {previewImage && (
        <Modal
          isOpen={Boolean(previewImage)}
          onClose={() => setPreviewImage(null)}
          title="Xem Hình Ảnh Kích Thước Lớn"
          size="xl"
        >
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              {previewImage.question}
            </p>
            <div className="rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center max-h-[70vh]">
              <img
                src={previewImage.url}
                alt="Ảnh minh chứng"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 text-xs font-semibold transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
