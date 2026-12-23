import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import './trang-tai-khoan.css';
import {
  LayoutDashboard,
  ClipboardList,
  CalendarClock,
  HeartHandshake,
  FileHeart,
  Package,
  Search,
  Filter,
  Eye,
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  PawPrint,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  Camera,
  ZoomIn,
  Plus,
  Star,
  Scale,
  Activity,
  Utensils,
  Sparkles,
  MessageSquare,
  RefreshCw,
  ChevronRight,
  ShieldCheck,
  Info,
  Upload,
  Trash2,
  Loader2,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Building2,
  CreditCard,
  RotateCcw,
  Ban,
  Receipt,
  ChevronLeft,
  Tag
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import ProfilePage from './TrangHoSoCaNhan';
import BankPaymentPanel from '../../components/common/KhungThanhToanNganHang';

const FALLBACK_PET_IMAGE = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80';
const CENTER_LOCATION = 'Trung tâm Cứu trợ & Bảo vệ Động vật PetUp Đà Nẵng (48 Cao Thắng, Hải Châu, Đà Nẵng)';

const formatNhomTuoi = (nhomTuoi) => {
  switch (nhomTuoi) {
    case 'BE_CON': return 'Bé con';
    case 'TRUONG_THANH': return 'Trưởng thành';
    case 'LON_TUOI': return 'Lớn tuổi';
    default: return nhomTuoi || 'Chưa cập nhật';
  }
};

const formatGioiTinh = (gioiTinh) => {
  switch (gioiTinh) {
    case 'DUC':
    case 'Đực': return 'Đực';
    case 'CAI':
    case 'Cái': return 'Cái';
    default: return gioiTinh || 'Chưa cập nhật';
  }
};

const formatDateVN = (isoStr) => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr).substring(0, 10);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  } catch {
    return String(isoStr).substring(0, 10);
  }
};

const formatTimeVN = (isoStr) => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) {
      const str = String(isoStr);
      return str.includes('T') ? str.split('T')[1].substring(0, 5) : '—';
    }
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '—';
  }
};

const formatDateTimeVN = (isoStr) => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr).replace('T', ' ').substring(0, 16);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} lúc ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return String(isoStr).replace('T', ' ').substring(0, 16);
  }
};

const shortCode = (prefix, id) => {
  if (!id) return `${prefix}---`;
  return `${prefix}-${String(id).replace(/-/g, '').substring(0, 6).toUpperCase()}`;
};

// Cấu hình badge theo đúng Enum TrangThaiNhanNuoi của Backend
const APPLICATION_STATUS_CONFIG = {
  CHO_DUYET: {
    label: 'Chờ duyệt',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  DA_DUYET: {
    label: 'Đã duyệt',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-600'
  },
  TU_CHOI: {
    label: 'Từ chối',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500'
  },
  DA_BAN_GIAO: {
    label: 'Đã bàn giao',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600'
  },
  DA_HUY: {
    label: 'Đã hủy',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400'
  }
};

// Cấu hình badge theo đúng Enum TrangThaiBanGiao của Backend
const HANDOVER_STATUS_CONFIG = {
  CHO_BAN_GIAO: {
    label: 'Đã hẹn lịch · Chờ bàn giao',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  DA_BAN_GIAO: {
    label: 'Đã bàn giao',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  DA_HUY: {
    label: 'Lịch hẹn đã hủy',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200'
  }
};

function ApplicationStatusBadge({ status }) {
  const cfg = APPLICATION_STATUS_CONFIG[status] || {
    label: status || 'Chưa xác định',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400'
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${cfg.badgeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
      <span>{cfg.label}</span>
    </span>
  );
}

function HandoverStatusBadge({ status }) {
  if (!status) return null;
  const cfg = HANDOVER_STATUS_CONFIG[status] || {
    label: status,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${cfg.badgeClass}`}>
      <CalendarClock className="w-3.5 h-3.5" />
      <span>{cfg.label}</span>
    </span>
  );
}

const FALLBACK_PRODUCT_IMAGE = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=400&q=80';

// Cấu hình badge theo đúng Enum TrangThaiDonHang của Backend
const ORDER_STATUS_CONFIG = {
  CHO_XAC_NHAN: {
    label: 'Chờ xác nhận',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  DANG_CHUAN_BI: {
    label: 'Đang chuẩn bị hàng',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500'
  },
  CHO_GIAO: {
    label: 'Chờ bàn giao',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    dotClass: 'bg-teal-600'
  },
  DANG_GIAO: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-600'
  },
  DA_GIAO: {
    label: 'Hoàn thành',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600'
  },
  DA_HUY: {
    label: 'Đã hủy',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400'
  }
};

// Cấu hình badge theo đúng Enum TrangThaiThanhToan của Backend
const PAYMENT_STATUS_CONFIG = {
  CHUA_THANH_TOAN: {
    label: 'Chưa thanh toán',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  },
  DA_THANH_TOAN: {
    label: 'Đã thanh toán',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  THAT_BAI: {
    label: 'Thanh toán thất bại',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200'
  },
  DA_HOAN_TIEN: {
    label: 'Đã hoàn tiền',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200'
  }
};

const PAYMENT_METHOD_LABELS = {
  TIEN_MAT: 'Tiền mặt khi nhận hàng (COD)',
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng (VietQR)',
  VN_PAY: 'Cổng thanh toán VNPAY',
  MOMO: 'Ví điện tử MoMo'
};

function OrderStatusBadge({ status, phuongThucNhan }) {
  const cfg = ORDER_STATUS_CONFIG[status] || {
    label: status || 'Chưa xác định',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400'
  };
  let displayLabel = cfg.label;
  if (phuongThucNhan === 'NHAN_TAI_CUA_HANG') {
    if (status === 'CHO_GIAO' || status === 'DANG_GIAO') displayLabel = 'Chờ bàn giao';
    if (status === 'DA_GIAO') displayLabel = 'Đã nhận tại trung tâm';
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${cfg.badgeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
      <span>{displayLabel}</span>
    </span>
  );
}

function PaymentStatusBadge({ status }) {
  const cfg = PAYMENT_STATUS_CONFIG[status] || {
    label: status || 'Chưa thanh toán',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${cfg.badgeClass}`}>
      <CreditCard className="w-3.5 h-3.5" />
      <span>{cfg.label}</span>
    </span>
  );
}

// Cấu hình badge theo đúng Enum TrangThaiBaoCao của Backend (4 trạng thái)
const REPORT_PERIOD_STATUS_CONFIG = {
  CHUA_DEN_HAN: {
    label: 'Chưa đến hạn',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400'
  },
  DEN_HAN: {
    label: 'Đến hạn',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  DA_NOP: {
    label: 'Đã nộp',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600'
  },
  QUA_HAN: {
    label: 'Quá hạn',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500'
  }
};

function ReportPeriodStatusBadge({ status }) {
  const cfg = REPORT_PERIOD_STATUS_CONFIG[status] || REPORT_PERIOD_STATUS_CONFIG.CHUA_DEN_HAN;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${cfg.badgeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
      <span>{cfg.label}</span>
    </span>
  );
}

// Lấy chuỗi ngày YYYY-MM-DD thống nhất theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
function getVietnamDateKey(dateInput) {
  if (!dateInput) return '';
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match && !trimmed.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(trimmed)) {
      return match[1];
    }
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

// Sử dụng trực tiếp trạng thái động do Backend tính theo múi giờ Việt Nam (Asia/Ho_Chi_Minh),
// ưu tiên kiểm tra ngayNop trước khi xét thời hạn.
const VALID_REPORT_STATUSES = new Set(['CHUA_DEN_HAN', 'DEN_HAN', 'DA_NOP', 'QUA_HAN']);

function resolveReportPeriodStatus(period) {
  if (!period) return 'CHUA_DEN_HAN';
  // Ưu tiên kiểm tra ngày nộp trước khi xét thời hạn
  if (Boolean(period.ngayNop || period.ngayBaoCao)) {
    return 'DA_NOP';
  }
  if (period.trangThai && VALID_REPORT_STATUSES.has(period.trangThai)) {
    return period.trangThai;
  }
  const dueKey = getVietnamDateKey(period.hanBaoCao);
  if (!dueKey) {
    return 'CHUA_DEN_HAN';
  }
  const todayKey = getVietnamDateKey(new Date());
  if (todayKey < dueKey) return 'CHUA_DEN_HAN';
  if (todayKey === dueKey) return 'DEN_HAN';
  return 'QUA_HAN';
}

function isPeriodEligibleToSubmit(period) {
  if (period?.daKhoa) return false;
  const st = resolveReportPeriodStatus(period);
  return st === 'DEN_HAN' || st === 'QUA_HAN';
}

function formatReportHealthLabel(val) {
  if (val === 'QUA_DOI') return 'Qua đời';
  if (val === 'KHOE_MANH') return 'Khỏe mạnh';
  if (val === 'ON_DINH') return 'Ổn định';
  if (val === 'CAN_THEO_DOI') return 'Cần theo dõi';
  return val || 'Khỏe mạnh';
}

function getReportHealthTextColor(val) {
  if (val === 'QUA_DOI') return 'text-rose-700';
  if (val === 'CAN_THEO_DOI') return 'text-amber-700';
  if (val === 'ON_DINH') return 'text-sky-700';
  return 'text-emerald-700';
}

function getReportImages(report) {
  if (!report) return [];
  if (Array.isArray(report.hinhAnhs) && report.hinhAnhs.length > 0) {
    return report.hinhAnhs.filter(Boolean);
  }
  return report.hinhAnh ? [report.hinhAnh] : [];
}

function getTodayVNDateInputValue() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function toDateInputValue(dateVal) {
  if (!dateVal) return '';
  return String(dateVal).slice(0, 10);
}

// Kiểm tra đơn đã bàn giao thực tế và tiến độ 3 kỳ báo cáo trong 90 ngày đầu (mỗi kỳ 30 ngày)
function getFollowUpStatus(ngayBanGiaoThucTe, petReports = []) {
  if (!ngayBanGiaoThucTe) {
    return {
      canReport: false,
      daysLeft: 0,
      deadlineStr: '—',
      expired: false,
      submittedCount: 0,
      nextPeriod: null,
      upcomingPeriod: null,
      eligiblePeriods: [],
      completedAllThree: false,
      isDeceased: false
    };
  }
  const handoverDate = new Date(ngayBanGiaoThucTe);
  if (Number.isNaN(handoverDate.getTime())) {
    return {
      canReport: false,
      daysLeft: 0,
      deadlineStr: '—',
      expired: false,
      submittedCount: 0,
      nextPeriod: null,
      upcomingPeriod: null,
      eligiblePeriods: [],
      completedAllThree: false,
      isDeceased: false
    };
  }
  // Tính đúng 90 ngày (3 kỳ x 30 ngày) kể từ ngày bàn giao thực tế
  const deadline = new Date(handoverDate.getTime() + 90 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const expired = diffMs < 0;

  const sortedPeriods = [...(petReports || [])].sort(
    (a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99)
  );
  const submittedCount = sortedPeriods.filter(
    r => resolveReportPeriodStatus(r) === 'DA_NOP'
  ).length;
  // Chỉ khóa theo dõi khi báo cáo Qua đời đã được quản lý xác nhận
  const isDeceased = sortedPeriods.some(
    r =>
      resolveReportPeriodStatus(r) === 'DA_NOP' &&
      r.tinhTrangSucKhoe === 'QUA_DOI' &&
      Boolean(r.daXacNhan || r.ngayXacNhan)
  );
  const eligiblePeriods = isDeceased ? [] : sortedPeriods.filter(isPeriodEligibleToSubmit);
  const nextPeriod = eligiblePeriods[0] || null;
  const upcomingPeriod = isDeceased
    ? null
    : (sortedPeriods.find(r => !r.daKhoa && resolveReportPeriodStatus(r) === 'CHUA_DEN_HAN') || null);
  const completedAllThree = sortedPeriods.length >= 3 && submittedCount >= 3;

  return {
    canReport: !isDeceased && !completedAllThree && eligiblePeriods.length > 0,
    daysLeft: Math.max(0, daysLeft),
    deadlineStr: formatDateVN(deadline.toISOString()),
    expired,
    submittedCount,
    nextPeriod,
    upcomingPeriod,
    eligiblePeriods,
    completedAllThree,
    isDeceased
  };
}

function AccountPagination({ currentPage, totalPages, totalElements, onPageChange, label = 'mục' }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-4 gap-3 text-sm">
      <span className="text-xs text-slate-500">
        Hiển thị trang <strong>{currentPage}</strong> / <strong>{totalPages}</strong> (tổng <strong>{totalElements}</strong> {label})
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium flex items-center gap-1 text-slate-700 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Trước</span>
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
          .reduce((acc, p, idx, arr) => {
            if (idx > 0 && p - arr[idx - 1] > 1) acc.push(-1);
            acc.push(p);
            return acc;
          }, [])
          .map((p, idx) =>
            p === -1 ? (
              <span key={`dots-${idx}`} className="px-1 text-slate-400">...</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors flex items-center justify-center ${p === currentPage
                  ? 'bg-[#eaf9f7] text-[#082b49] border border-[#bfeae4]'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
              >
                {p}
              </button>
            )
          )}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium flex items-center gap-1 text-slate-700 transition-colors"
        >
          <span>Sau</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function TrangTaiKhoan({ currentUser, showToast, onAddToCart, onRefreshCart }) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  // Xác định phân mục hiện tại từ URL
  const currentSection = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith('/tai-khoan/thong-tin-ca-nhan')) return 'profile';
    if (path.startsWith('/tai-khoan/don-nhan-nuoi/') && params.id) return 'application-detail';
    if (path.startsWith('/tai-khoan/don-nhan-nuoi')) return 'applications';
    if (path.startsWith('/tai-khoan/lich-hen')) return 'appointments';
    if (path.startsWith('/tai-khoan/thu-cung-da-nhan')) return 'adopted-pets';
    if (path.startsWith('/tai-khoan/bao-cao/') && params.id) return 'report-detail';
    if (path.startsWith('/tai-khoan/bao-cao')) return 'reports';
    if (path.startsWith('/tai-khoan/don-hang/') && params.id) return 'order-detail';
    if (path.startsWith('/tai-khoan/don-hang')) return 'orders';
    return 'overview';
  }, [location.pathname, params.id]);

  // State dữ liệu thực tế từ Backend
  const [adoptions, setAdoptions] = useState([]);
  const [handovers, setHandovers] = useState([]);
  const [reports, setReports] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // State bộ lọc trang Danh sách đơn đăng ký nhận nuôi (Mặc định hiển thị tất cả, ưu tiên Đã duyệt lên đầu)
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('ALL');

  // State trang Chi tiết đơn đăng ký nhận nuôi
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [surveyDetail, setSurveyDetail] = useState(null);
  const [selectedAppFallback, setSelectedAppFallback] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  // State bộ lọc trang Lịch hẹn (Mặc định hiển thị tất cả, ưu tiên Đã hẹn lịch · Chờ bàn giao lên đầu)
  const [appointmentTab, setAppointmentTab] = useState('ALL');
  const [selectedAppointmentModal, setSelectedAppointmentModal] = useState(null);

  // State trang Báo cáo sau nhận nuôi & Form tạo báo cáo (Mặc định hiển thị tất cả theo từng thú cưng cho dễ theo dõi)
  const [reportTab, setReportTab] = useState('ALL');
  const [reportFilterPet, setReportFilterPet] = useState('ALL');
  const [isCreateReportOpen, setIsCreateReportOpen] = useState(false);
  const [isConfirmSubmitReportOpen, setIsConfirmSubmitReportOpen] = useState(false);
  const [uploadingReportImg, setUploadingReportImg] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportForm, setReportForm] = useState({
    hoSoNhanNuoiId: '',
    baoCaoId: '',
    lanBaoCao: 1,
    canNang: '',
    tinhTrangSucKhoe: 'KHOE_MANH',
    ngayThuCungMat: '',
    nguyenNhanMat: '',
    tinhTrangAnUong: '',
    tinhTrangSinhHoat: '',
    tinhTrangBenhLy: '',
    noiDungChamSoc: '',
    hinhAnhs: [],
    ghiChu: ''
  });

  // State trang Chi tiết báo cáo
  const [selectedReportDetail, setSelectedReportDetail] = useState(null);
  const [reportDetailLoading, setReportDetailLoading] = useState(false);

  // State trang Đơn hàng của tôi, Chi tiết đơn hàng, Hủy đơn & Lịch sử mua hàng
  const [orderTab, setOrderTab] = useState('ALL_ORDERS'); // 'ALL_ORDERS' | 'PURCHASE_HISTORY'
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderPage, setOrderPage] = useState(0);
  const ORDERS_PAGE_SIZE = 5;

  // Options trạng thái tải động từ Backend API (Enum)
  const [adoptionStatusOptions, setAdoptionStatusOptions] = useState([]);
  const [handoverStatusOptions, setHandoverStatusOptions] = useState([]);
  const [orderStatusOptions, setOrderStatusOptions] = useState([]);

  // Phân trang & dữ liệu Đơn nhận nuôi (Tab 1)
  const [appCurrentPage, setAppCurrentPage] = useState(1);
  const [appPageData, setAppPageData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [appLoading, setAppLoading] = useState(false);

  // Phân trang & dữ liệu Lịch hẹn & Bàn giao (Tab 2)
  const [handoverStatusFilter, setHandoverStatusFilter] = useState('ALL');
  const [handoverCurrentPage, setHandoverCurrentPage] = useState(1);
  const [handoverPageData, setHandoverPageData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [handoverLoading, setHandoverLoading] = useState(false);

  // Phân trang & dữ liệu Báo cáo chăm sóc (Tab 3)
  const [reportCurrentPage, setReportCurrentPage] = useState(1);
  const [reportPageData, setReportPageData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [reportLoading, setReportLoading] = useState(false);

  // Phân trang & dữ liệu Đơn hàng (Tab 4)
  const [orderCurrentPage, setOrderCurrentPage] = useState(1);
  const [orderPageData, setOrderPageData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [orderListLoading, setOrderListLoading] = useState(false);

  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [orderDetailError, setOrderDetailError] = useState(null);

  const [cancelOrderModal, setCancelOrderModal] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingOrder, setCancellingOrder] = useState(false);

  const [cancelAdoptionModal, setCancelAdoptionModal] = useState(null);
  const [cancelAdoptionReason, setCancelAdoptionReason] = useState('');
  const [cancellingAdoption, setCancellingAdoption] = useState(false);

  // Modal chọn phương án xử lý đơn mua kèm sau khi đơn nhận nuôi bị hủy
  const [bundleActionModal, setBundleActionModal] = useState(null);
  const [bundleActionForm, setBundleActionForm] = useState({
    hanhDong: 'NHAN_TAI_CUA_HANG',
    tenNguoiNhan: '',
    soDienThoai: '',
    diaChiGiaoHang: '',
    lyDoHuy: ''
  });
  const [submittingBundleAction, setSubmittingBundleAction] = useState(false);

  const handleOpenBundleActionModal = (order) => {
    if (!order) return;
    setBundleActionModal(order);
    setBundleActionForm({
      hanhDong: 'NHAN_TAI_CUA_HANG',
      tenNguoiNhan: currentUser?.hoTen || order.tenNguoiDung || '',
      soDienThoai: currentUser?.soDienThoai || order.soDienThoaiNguoiDung || '',
      diaChiGiaoHang: currentUser?.diaChi || '',
      lyDoHuy: ''
    });
  };

  const handleSubmitBundleAction = async (e) => {
    e.preventDefault();
    if (!bundleActionModal) return;

    const { hanhDong, tenNguoiNhan, soDienThoai, diaChiGiaoHang, lyDoHuy } = bundleActionForm;
    if (hanhDong === 'GIAO_HANG_TAN_NOI') {
      if (!tenNguoiNhan.trim()) {
        showToast('Vui lòng nhập họ tên người nhận hàng!', 'warning');
        return;
      }
      if (!soDienThoai.trim()) {
        showToast('Vui lòng nhập số điện thoại người nhận hàng!', 'warning');
        return;
      }
      if (!diaChiGiaoHang.trim()) {
        showToast('Vui lòng nhập địa chỉ giao hàng tận nơi!', 'warning');
        return;
      }
    }

    setSubmittingBundleAction(true);
    try {
      const res = await apiClient.resolveBundledOrderAfterAdoptionCancel(bundleActionModal.id, {
        hanhDong,
        tenNguoiNhan: tenNguoiNhan.trim(),
        soDienThoai: soDienThoai.trim(),
        diaChiGiaoHang: diaChiGiaoHang.trim(),
        lyDoHuy: lyDoHuy.trim()
      });

      if (res.success) {
        if (selectedOrderDetail && String(selectedOrderDetail.id) === String(bundleActionModal.id) && res.data) {
          setSelectedOrderDetail(res.data);
        }
        setBundleActionModal(null);
        await Promise.all([
          fetchPortalData({ silent: true }),
          fetchMyOrdersPage({ silent: true })
        ]);
        const successMsg =
          hanhDong === 'HUY_DON'
            ? 'Đã hủy đơn hàng đi kèm thành công.'
            : hanhDong === 'NHAN_TAI_CUA_HANG'
              ? 'Đã chuyển đơn hàng sang Đơn lẻ — Tiếp tục nhận tại cửa hàng!'
              : 'Đã chuyển đơn hàng sang Đơn lẻ — Giao hàng tận nơi!';
        showToast(successMsg, 'success');
      } else {
        showToast(res.message || 'Không thể xử lý yêu cầu đơn hàng', 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmittingBundleAction(false);
    }
  };

  // Tải toàn bộ dữ liệu nhận nuôi & tài khoản từ Backend
  const fetchPortalData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const [adoptionsRes, handoversRes, reportsRes, ordersRes] = await Promise.all([
        apiClient.getMyAdoptions(),
        apiClient.getMyHandovers(),
        apiClient.getMyReports(),
        apiClient.getMyOrders()
      ]);

      if (adoptionsRes.success) {
        setAdoptions(adoptionsRes.data || []);
      } else if (!silent) {
        setError(adoptionsRes.message || 'Không thể tải danh sách đơn nhận nuôi');
      }

      if (handoversRes.success) {
        setHandovers(handoversRes.data || []);
      }

      if (reportsRes.success) {
        setReports(reportsRes.data || []);
      }

      if (ordersRes.success) {
        setOrders(ordersRes.data || []);
      }
    } catch (err) {
      if (!silent) setError(err.message || 'Lỗi kết nối máy chủ');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortalData({ silent: false });
  }, [fetchPortalData]);

  // Tải các tùy chọn trạng thái từ Backend API
  useEffect(() => {
    let isMounted = true;
    apiClient.getTuyChon('trang-thai-nhan-nuoi').then(res => {
      if (isMounted && res.success && Array.isArray(res.data)) {
        setAdoptionStatusOptions(res.data);
      }
    });
    apiClient.getTuyChon('trang-thai-ban-giao').then(res => {
      if (isMounted && res.success && Array.isArray(res.data)) {
        setHandoverStatusOptions(res.data);
      }
    });
    apiClient.getTuyChon('trang-thai-don-hang').then(res => {
      if (isMounted && res.success && Array.isArray(res.data)) {
        setOrderStatusOptions(res.data);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Backend Filter & Phân trang Đơn nhận nuôi
  const fetchMyAdoptionsPage = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setAppLoading(true);
    const params = {
      keyword: appSearch.trim() || undefined,
      trangThai: appStatusFilter !== 'ALL' ? appStatusFilter : undefined,
      page: appCurrentPage - 1,
      size: 6
    };
    const res = await apiClient.getMyFilterAdoptions(params);
    if (res.success && res.data) {
      setAppPageData(res.data);
    }
    if (!silent) setAppLoading(false);
  }, [appCurrentPage, appSearch, appStatusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMyAdoptionsPage({ silent: false });
    }, appSearch ? 350 : 0);
    return () => clearTimeout(timer);
  }, [fetchMyAdoptionsPage, appSearch]);

  useEffect(() => {
    setAppCurrentPage(1);
  }, [appSearch, appStatusFilter]);

  const handleResetAppFilters = () => {
    setAppSearch('');
    setAppStatusFilter('ALL');
    setAppCurrentPage(1);
  };

  // 2. Backend Filter & Phân trang Lịch hẹn & Bàn giao
  const fetchMyHandoversPage = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setHandoverLoading(true);
    const params = {
      tab: appointmentTab !== 'ALL' ? appointmentTab : undefined,
      trangThai: handoverStatusFilter !== 'ALL' ? handoverStatusFilter : undefined,
      page: handoverCurrentPage - 1,
      size: 6
    };
    const res = await apiClient.getMyFilterHandovers(params);
    if (res.success && res.data) {
      setHandoverPageData(res.data);
    }
    if (!silent) setHandoverLoading(false);
  }, [appointmentTab, handoverStatusFilter, handoverCurrentPage]);

  useEffect(() => {
    fetchMyHandoversPage({ silent: false });
  }, [fetchMyHandoversPage]);

  useEffect(() => {
    setHandoverCurrentPage(1);
  }, [appointmentTab, handoverStatusFilter]);

  const handleResetHandoverFilters = () => {
    setAppointmentTab('ALL');
    setHandoverStatusFilter('ALL');
    setHandoverCurrentPage(1);
  };

  // 3. Backend Filter & Phân trang Báo cáo chăm sóc
  const fetchMyReportsPage = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setReportLoading(true);
    const params = {
      hoSoNhanNuoiId: reportFilterPet !== 'ALL' ? reportFilterPet : undefined,
      page: reportCurrentPage - 1,
      size: 6
    };
    const res = await apiClient.getMyFilterReports(params);
    if (res.success && res.data) {
      setReportPageData(res.data);
    }
    if (!silent) setReportLoading(false);
  }, [reportFilterPet, reportCurrentPage]);

  useEffect(() => {
    fetchMyReportsPage({ silent: false });
  }, [fetchMyReportsPage]);

  useEffect(() => {
    setReportCurrentPage(1);
  }, [reportFilterPet]);

  const handleResetReportFilters = () => {
    setReportFilterPet('ALL');
    setReportTab('ALL');
    setReportCurrentPage(1);
  };

  // 4. Backend Filter & Phân trang Đơn hàng
  const fetchMyOrdersPage = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setOrderListLoading(true);
    const params = {
      keyword: orderSearch.trim() || undefined,
      trangThai: orderStatusFilter !== 'ALL' ? orderStatusFilter : undefined,
      page: orderCurrentPage - 1,
      size: 5
    };
    const res = await apiClient.getMyFilterOrders(params);
    if (res.success && res.data) {
      setOrderPageData(res.data);
    }
    if (!silent) setOrderListLoading(false);
  }, [orderCurrentPage, orderSearch, orderStatusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMyOrdersPage({ silent: false });
    }, orderSearch ? 350 : 0);
    return () => clearTimeout(timer);
  }, [fetchMyOrdersPage, orderSearch]);

  // Đồng bộ toàn bộ dữ liệu khu vực tài khoản ngay lập tức khi quản lý cập nhật đơn, lịch hẹn, báo cáo hoặc đơn hàng
  useRealtimeSync(
    ['adoptions', 'handovers', 'reports', 'orders', 'pets', 'posts', 'products'],
    (payload) => {
      const incoming = payload?.domains || ['*'];
      const all = incoming.includes('*');
      fetchPortalData({ silent: true });
      if (all || incoming.some((d) => ['adoptions', 'pets', 'posts', 'handovers'].includes(d))) {
        fetchMyAdoptionsPage({ silent: true });
      }
      if (all || incoming.some((d) => ['handovers', 'adoptions', 'pets'].includes(d))) {
        fetchMyHandoversPage({ silent: true });
      }
      if (all || incoming.some((d) => ['reports', 'handovers', 'pets'].includes(d))) {
        fetchMyReportsPage({ silent: true });
      }
      if (all || incoming.some((d) => ['orders', 'products'].includes(d))) {
        fetchMyOrdersPage({ silent: true });
      }
    }
  );

  useEffect(() => {
    setOrderCurrentPage(1);
  }, [orderSearch, orderStatusFilter]);

  const handleResetOrderFilters = () => {
    setOrderSearch('');
    setOrderStatusFilter('ALL');
    setOrderCurrentPage(1);
  };

  // Tải chi tiết đơn & phiếu khảo sát khi ở route /tai-khoan/don-nhan-nuoi/:id
  useEffect(() => {
    if (currentSection === 'application-detail' && params.id) {
      let isMounted = true;
      const fallback = adoptions.find(a => String(a.id) === String(params.id)) || null;
      if (!fallback) {
        setDetailLoading(true);
        setSurveyDetail(null);
      }
      setDetailError(null);
      if (fallback) {
        setSelectedAppFallback(fallback);
      }

      Promise.all([
        apiClient.getChiTietPhieuKhaoSat(params.id),
        apiClient.getAdoptionById(params.id)
      ])
        .then(([surveyRes, appRes]) => {
          if (!isMounted) return;
          if (appRes.success && appRes.data) {
            setSelectedAppFallback(appRes.data);
          }
          if (surveyRes.success && surveyRes.data) {
            setSurveyDetail(surveyRes.data);
          } else if (!appRes.success) {
            setDetailError(surveyRes.message || appRes.message || 'Không tìm thấy đơn đăng ký nhận nuôi này.');
          }
        })
        .catch((err) => {
          if (isMounted) setDetailError(err.message);
        })
        .finally(() => {
          if (isMounted) setDetailLoading(false);
        });

      return () => { isMounted = false; };
    }
  }, [currentSection, params.id, adoptions]);

  // Tải chi tiết báo cáo khi ở route /tai-khoan/bao-cao/:id
  useEffect(() => {
    if (currentSection === 'report-detail' && params.id) {
      let isMounted = true;
      const existing = reports.find(r => String(r.id) === String(params.id));
      if (existing) {
        setSelectedReportDetail(existing);
      } else {
        setReportDetailLoading(true);
      }
      apiClient.getReportById(params.id)
        .then((res) => {
          if (!isMounted) return;
          if (res.success && res.data) {
            setSelectedReportDetail(res.data);
          } else if (!existing) {
            showToast(res.message || 'Không thể tải chi tiết báo cáo', 'error');
          }
        })
        .finally(() => {
          if (isMounted) setReportDetailLoading(false);
        });
      return () => { isMounted = false; };
    }
  }, [currentSection, params.id, reports, showToast]);

  // Tải chi tiết đơn hàng từ Backend khi ở route /tai-khoan/don-hang/:id
  useEffect(() => {
    if (currentSection === 'order-detail' && params.id) {
      let isMounted = true;
      setOrderDetailError(null);
      const existing = orders.find(o => String(o.id) === String(params.id)) || null;
      if (existing) {
        setSelectedOrderDetail(existing);
      } else {
        setOrderDetailLoading(true);
        setSelectedOrderDetail(null);
      }
      apiClient.getOrderById(params.id)
        .then((res) => {
          if (!isMounted) return;
          if (res.success && res.data) {
            setSelectedOrderDetail(res.data);
          } else if (!existing) {
            setOrderDetailError(res.message || 'Không tìm thấy đơn hàng hoặc bạn không có quyền xem đơn hàng này.');
          }
        })
        .catch((err) => {
          if (isMounted && !existing) {
            setOrderDetailError(err.message || 'Lỗi tải chi tiết đơn hàng');
          }
        })
        .finally(() => {
          if (isMounted) setOrderDetailLoading(false);
        });
      return () => { isMounted = false; };
    }
  }, [currentSection, params.id, orders]);

  // Hợp nhất danh sách lịch hẹn từ handovers & adoptions có lịch hẹn
  const appointmentList = useMemo(() => {
    const mapByHoSo = new Map();

    for (const h of handovers) {
      if (h.ngayHen || h.trangThai) {
        mapByHoSo.set(String(h.hoSoNhanNuoiId || h.id), h);
      }
    }

    for (const app of adoptions) {
      const key = String(app.id);
      if (!mapByHoSo.has(key) && (app.ngayHen || app.phieuBanGiaoId)) {
        mapByHoSo.set(key, {
          id: app.phieuBanGiaoId || app.id,
          hoSoNhanNuoiId: app.id,
          trangThaiHoSo: app.trangThai,
          thuCungId: app.thuCungId,
          tenThuCung: app.tenThuCung,
          loaiThuCung: app.loaiThuCung,
          gioiTinhThuCung: app.gioiTinhThuCung,
          nhomTuoiThuCung: app.nhomTuoiThuCung,
          canNangThuCung: app.canNangThuCung,
          hinhAnhThuCung: app.hinhAnhThuCung,
          ngayHen: app.ngayHen,
          ghiChuHen: app.ghiChuHen,
          ngayBanGiaoThucTe: app.ngayBanGiaoThucTe,
          ghiChuBanGiao: app.ghiChuBanGiao,
          duongDanAnh: app.duongDanAnhBanGiao,
          tenNguoiBanGiao: app.tenNguoiBanGiao,
          trangThai: app.trangThaiBanGiao || (app.trangThai === 'DA_BAN_GIAO' ? 'DA_BAN_GIAO' : 'CHO_BAN_GIAO')
        });
      }
    }

    return Array.from(mapByHoSo.values()).sort((a, b) => {
      const tA = a.ngayHen || a.ngayBanGiaoThucTe || '';
      const tB = b.ngayHen || b.ngayBanGiaoThucTe || '';
      return String(tB).localeCompare(String(tA));
    });
  }, [handovers, adoptions]);

  // Danh sách thú cưng đã được bàn giao thực tế thành công (DA_BAN_GIAO + ngayBanGiaoThucTe != null)
  const adoptedPetsList = useMemo(() => {
    const completed = [];
    const seenHoSo = new Set();

    for (const app of adoptions) {
      const isHandedOver =
        (app.trangThai === 'DA_BAN_GIAO' || app.trangThaiBanGiao === 'DA_BAN_GIAO') &&
        Boolean(app.ngayBanGiaoThucTe);

      if (isHandedOver) {
        seenHoSo.add(String(app.id));
        completed.push({
          hoSoNhanNuoiId: app.id,
          phieuBanGiaoId: app.phieuBanGiaoId,
          thuCungId: app.thuCungId,
          tenThuCung: app.tenThuCung,
          loaiThuCung: app.loaiThuCung,
          gioiTinhThuCung: app.gioiTinhThuCung,
          nhomTuoiThuCung: app.nhomTuoiThuCung,
          canNangThuCung: app.canNangThuCung,
          hinhAnhThuCung: app.hinhAnhThuCung,
          ngayGui: app.ngayGui,
          ngayDuyet: app.ngayDuyet,
          ngayHen: app.ngayHen,
          ngayBanGiaoThucTe: app.ngayBanGiaoThucTe,
          ghiChuBanGiao: app.ghiChuBanGiao,
          duongDanAnhBanGiao: app.duongDanAnhBanGiao,
          tenNguoiBanGiao: app.tenNguoiBanGiao || app.tenNguoiDuyet || 'Nhân viên Trung tâm PetUp'
        });
      }
    }

    for (const h of handovers) {
      const key = String(h.hoSoNhanNuoiId);
      if (!seenHoSo.has(key) && h.trangThai === 'DA_BAN_GIAO' && Boolean(h.ngayBanGiaoThucTe || h.ngayBanGiao)) {
        seenHoSo.add(key);
        completed.push({
          hoSoNhanNuoiId: h.hoSoNhanNuoiId,
          phieuBanGiaoId: h.id,
          thuCungId: h.thuCungId,
          tenThuCung: h.tenThuCung,
          loaiThuCung: h.loaiThuCung,
          gioiTinhThuCung: h.gioiTinhThuCung,
          nhomTuoiThuCung: h.nhomTuoiThuCung,
          canNangThuCung: h.canNangThuCung,
          hinhAnhThuCung: h.hinhAnhThuCung,
          ngayHen: h.ngayHen,
          ngayBanGiaoThucTe: h.ngayBanGiaoThucTe || h.ngayBanGiao,
          ghiChuBanGiao: h.ghiChuBanGiao || h.ghiChu,
          duongDanAnhBanGiao: h.duongDanAnh,
          tenNguoiBanGiao: h.tenNguoiBanGiao || 'Nhân viên Trung tâm PetUp'
        });
      }
    }

    return completed.sort((a, b) =>
      String(b.ngayBanGiaoThucTe || '').localeCompare(String(a.ngayBanGiaoThucTe || ''))
    );
  }, [adoptions, handovers]);

  // Số liệu thống kê thực tế cho Trang Tổng Quan Nhận Nuôi & Danh mục quản lý
  const stats = useMemo(() => {
    const totalApplications = adoptions.length;
    const choDuyetApplications = adoptions.filter(a => a.trangThai === 'CHO_DUYET').length;
    const pendingApplications = choDuyetApplications;
    const daDuyetApplications = adoptions.filter(a => a.trangThai === 'DA_DUYET').length;
    const tuChoiApplications = adoptions.filter(a => a.trangThai === 'TU_CHOI').length;
    const daBanGiaoApplications = adoptions.filter(a => a.trangThai === 'DA_BAN_GIAO').length;
    const daHuyApplications = adoptions.filter(a => a.trangThai === 'DA_HUY').length;

    const upcomingAppointments = appointmentList.filter(
      item => item.trangThai === 'CHO_BAN_GIAO'
    ).length;
    const pastAppointments = appointmentList.filter(
      item => item.trangThai === 'DA_BAN_GIAO'
    ).length;
    const cancelledAppointments = appointmentList.filter(
      item => item.trangThai === 'DA_HUY'
    ).length;

    const adoptedPetsCount = adoptedPetsList.length;
    const submittedReportsCount = reports.filter(
      r => resolveReportPeriodStatus(r) === 'DA_NOP'
    ).length;
    const dueReportsCount = reports.filter(r => {
      if (r.daKhoa) return false;
      const st = resolveReportPeriodStatus(r);
      return st === 'DEN_HAN' || st === 'QUA_HAN';
    }).length;
    const denHanReportsCount = reports.filter(
      r => !r.daKhoa && resolveReportPeriodStatus(r) === 'DEN_HAN'
    ).length;
    const upcomingReportsCount = reports.filter(
      r => !r.daKhoa && resolveReportPeriodStatus(r) === 'CHUA_DEN_HAN'
    ).length;

    const activeOrdersCount = orders.filter(o =>
      ['CHO_XAC_NHAN', 'DANG_CHUAN_BI', 'CHO_GIAO', 'DANG_GIAO'].includes(o.trangThai)
    ).length;
    const preparingOrdersCount = orders.filter(
      o => o.trangThai === 'DANG_CHUAN_BI'
    ).length;
    const pendingBundleDecisionCount = orders.filter(
      o => Boolean(o.canChonPhuongAnXuLy)
    ).length;

    return {
      totalApplications,
      pendingApplications,
      choDuyetApplications,
      daDuyetApplications,
      tuChoiApplications,
      daBanGiaoApplications,
      daHuyApplications,
      upcomingAppointments,
      pastAppointments,
      cancelledAppointments,
      adoptedPetsCount,
      submittedReportsCount,
      dueReportsCount,
      denHanReportsCount,
      upcomingReportsCount,
      activeOrdersCount,
      preparingOrdersCount,
      pendingBundleDecisionCount
    };
  }, [adoptions, appointmentList, adoptedPetsList, reports, orders]);

  // Dữ liệu danh sách phân trang được tải và lọc trực tiếp từ Backend API
  const adoptionsList = appPageData.content || [];
  const appointmentsList = handoverPageData.content || [];
  const reportsList = reportPageData.content || [];
  const ordersList = orderPageData.content || [];

  // Lịch sử mua hàng: tổng hợp tất cả sản phẩm đã từng đặt mua (ưu tiên đơn đã giao / đơn hợp lệ)
  const purchasedItemsHistory = useMemo(() => {
    const mapByProduct = new Map();
    for (const order of orders) {
      if (order.trangThai === 'DA_HUY') continue;
      for (const item of order.chiTietDonHangs || []) {
        if (!item.sanPhamId) continue;
        const key = String(item.sanPhamId);
        const existing = mapByProduct.get(key);
        if (!existing) {
          mapByProduct.set(key, {
            sanPhamId: item.sanPhamId,
            tenSanPham: item.tenSanPham,
            duongDanAnh: item.duongDanAnh,
            donViTinh: item.donViTinh || 'Sản phẩm',
            donGiaMuaGanNhat: item.donGia,
            giaSauGiamHienTai: item.giaSauGiamHienTai ?? item.giaBanHienTai ?? item.donGia,
            soLuongTonHienTai: item.soLuongTonHienTai ?? 0,
            trangThaiSanPhamHienTai: item.trangThaiSanPhamHienTai || 'DANG_BAN',
            tongSoLuongDaMua: Number(item.soLuong || 0),
            soLanMua: 1,
            ngayMuaGanNhat: order.ngayDat,
            donHangGanNhatId: order.id,
            trangThaiDonGanNhat: order.trangThai
          });
        } else {
          existing.tongSoLuongDaMua += Number(item.soLuong || 0);
          existing.soLanMua += 1;
          if (String(order.ngayDat || '') > String(existing.ngayMuaGanNhat || '')) {
            existing.ngayMuaGanNhat = order.ngayDat;
            existing.donGiaMuaGanNhat = item.donGia;
            existing.donHangGanNhatId = order.id;
            existing.trangThaiDonGanNhat = order.trangThai;
            existing.soLuongTonHienTai = item.soLuongTonHienTai ?? existing.soLuongTonHienTai;
            existing.trangThaiSanPhamHienTai = item.trangThaiSanPhamHienTai || existing.trangThaiSanPhamHienTai;
          }
        }
      }
    }
    return Array.from(mapByProduct.values()).sort((a, b) =>
      String(b.ngayMuaGanNhat || '').localeCompare(String(a.ngayMuaGanNhat || ''))
    );
  }, [orders]);

  // Mở modal xác nhận hủy đơn hàng
  const handleOpenCancelOrder = (order) => {
    if (!order) return;
    if (order.trangThai !== 'CHO_XAC_NHAN' && order.trangThai !== 'DANG_CHUAN_BI') {
      showToast('Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận hoặc Đang chuẩn bị.', 'warning');
      return;
    }
    setCancelOrderModal({
      id: order.id,
      code: shortCode('DH', order.id),
      tongTien: order.tongTien,
      trangThaiThanhToan: order.trangThaiThanhToan
    });
    setCancelReason('');
  };

  // Xác nhận hủy đơn hàng gọi API Backend
  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancelOrderModal?.id) return;
    if (!cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy đơn hàng!', 'warning');
      return;
    }
    setCancellingOrder(true);
    try {
      const res = await apiClient.cancelMyOrder(cancelOrderModal.id, cancelReason.trim());
      if (res.success) {
        showToast('Đã hủy đơn hàng thành công và hoàn lại tồn kho sản phẩm!', 'success');
        const updatedOrder = res.data;
        setOrders(prev => prev.map(o => (String(o.id) === String(cancelOrderModal.id) ? (updatedOrder || { ...o, trangThai: 'DA_HUY' }) : o)));
        if (selectedOrderDetail && String(selectedOrderDetail.id) === String(cancelOrderModal.id)) {
          setSelectedOrderDetail(updatedOrder);
        }
        setCancelOrderModal(null);
        setCancelReason('');
      } else {
        showToast(res.message || 'Không thể hủy đơn hàng này', 'error');
      }
    } catch (err) {
      showToast('Lỗi hủy đơn hàng: ' + err.message, 'error');
    } finally {
      setCancellingOrder(false);
    }
  };

  // Mở modal xác nhận hủy đơn đăng ký nhận nuôi (chỉ khi đơn chưa được duyệt: CHO_DUYET)
  const handleOpenCancelAdoption = (app) => {
    if (!app?.id) return;
    const st = app.trangThai || app.trangThaiHoSo;
    if (st !== 'CHO_DUYET') {
      showToast('Chỉ có thể hủy đơn đăng ký nhận nuôi khi đơn chưa được duyệt.', 'warning');
      return;
    }
    setCancelAdoptionModal({
      id: app.id,
      code: shortCode('HS', app.id),
      tenThuCung: app.tenThuCung || app.thuCung?.tenThuCung || 'thú cưng'
    });
    setCancelAdoptionReason('');
  };

  // Xác nhận hủy đơn đăng ký nhận nuôi (gửi lý do hủy, cập nhật trạng thái DA_HUY, nguoi_duyet_id = null)
  const handleConfirmCancelAdoption = async (e) => {
    e.preventDefault();
    if (!cancelAdoptionModal?.id) return;
    const reason = cancelAdoptionReason.trim();
    if (!reason) {
      showToast('Vui lòng nhập lý do hủy đơn đăng ký nhận nuôi!', 'warning');
      return;
    }
    setCancellingAdoption(true);
    try {
      const res = await apiClient.cancelMyAdoption(cancelAdoptionModal.id, reason);
      if (res.success) {
        const updatedApp = res.data;
        showToast('Đã hủy đơn đăng ký nhận nuôi thành công!', 'success');
        setAdoptions((prev) =>
          prev.map((item) =>
            String(item.id) === String(cancelAdoptionModal.id)
              ? {
                  ...item,
                  ...(updatedApp || {}),
                  trangThai: 'DA_HUY',
                  lyDoHuy: updatedApp?.lyDoHuy ?? reason,
                  nguoiDuyetId: null,
                  tenNguoiDuyet: null
                }
              : item
          )
        );
        if (
          surveyDetail &&
          String(surveyDetail.hoSoNhanNuoiId || params.id) === String(cancelAdoptionModal.id)
        ) {
          setSurveyDetail((prev) =>
            prev
              ? {
                  ...prev,
                  trangThaiHoSo: 'DA_HUY',
                  lyDoHuy: updatedApp?.lyDoHuy ?? reason,
                  nguoiDuyetId: null,
                  tenNguoiDuyet: null,
                  ngayDuyet: null
                }
              : prev
          );
        }
        setCancelAdoptionModal(null);
        setCancelAdoptionReason('');
        await Promise.all([
          fetchPortalData({ silent: true }),
          fetchMyAdoptionsPage({ silent: true })
        ]);
      } else {
        showToast(res.message || 'Không thể hủy đơn đăng ký nhận nuôi', 'error');
      }
    } catch (err) {
      showToast('Không thể hủy đơn đăng ký nhận nuôi: ' + err.message, 'error');
    } finally {
      setCancellingAdoption(false);
    }
  };

  // Mở modal gửi báo cáo cho kỳ báo cáo của thú cưng đã bàn giao thực tế (chỉ mở cho kỳ DEN_HAN hoặc QUA_HAN)
  const handleOpenCreateReport = (defaultHoSoId = '', targetPeriod = null) => {
    const getPetPeriods = (hoSoId) =>
      reports
        .filter(r => String(r.hoSoNhanNuoiId) === String(hoSoId))
        .sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));

    if (adoptedPetsList.length === 0) {
      showToast(
        'Bạn hiện chưa có thú cưng nào đã hoàn tất bàn giao thực tế để gửi báo cáo sau nhận nuôi.',
        'warning'
      );
      return;
    }

    // Nếu người dùng nhấn trực tiếp vào 1 kỳ báo cáo cụ thể
    if (targetPeriod) {
      const targetStatus = resolveReportPeriodStatus(targetPeriod);
      if (targetStatus === 'CHUA_DEN_HAN') {
        showToast(
          'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
          'warning'
        );
        return;
      }
      if (targetStatus === 'DA_NOP') {
        showToast(
          `Báo cáo Lần ${targetPeriod.lanBaoCao || 1} đã được nộp trước đó, không thể gửi lại.`,
          'warning'
        );
        return;
      }
    }

    // Nếu truyền defaultHoSoId cụ thể, kiểm tra thú cưng đó trước
    if (defaultHoSoId) {
      const targetPet = adoptedPetsList.find(p => String(p.hoSoNhanNuoiId) === String(defaultHoSoId));
      if (targetPet) {
        const petPeriods = getPetPeriods(targetPet.hoSoNhanNuoiId);
        const followUp = getFollowUpStatus(targetPet.ngayBanGiaoThucTe, petPeriods);
        if (followUp.completedAllThree) {
          showToast(
            `Bé ${targetPet.tenThuCung} đã hoàn thành đủ 3 kỳ báo cáo sau nhận nuôi (không thể gửi báo cáo thứ 4).`,
            'info'
          );
          return;
        }
        if (!followUp.canReport) {
          showToast(
            'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
            'warning'
          );
          return;
        }
      }
    }

    const eligiblePets = adoptedPetsList.filter((p) => {
      const pReports = getPetPeriods(p.hoSoNhanNuoiId);
      return getFollowUpStatus(p.ngayBanGiaoThucTe, pReports).canReport;
    });

    if (eligiblePets.length === 0) {
      const allCompleted = adoptedPetsList.every((p) => {
        const pReports = getPetPeriods(p.hoSoNhanNuoiId);
        return getFollowUpStatus(p.ngayBanGiaoThucTe, pReports).completedAllThree;
      });
      if (allCompleted) {
        showToast(
          'Bạn đã hoàn thành đủ 3 lần báo cáo sau nhận nuôi cho tất cả thú cưng đã bàn giao.',
          'info'
        );
      } else {
        showToast(
          'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
          'warning'
        );
      }
      return;
    }

    const chosenId = defaultHoSoId || eligiblePets[0].hoSoNhanNuoiId;
    const chosenPet =
      eligiblePets.find(p => String(p.hoSoNhanNuoiId) === String(chosenId)) ||
      eligiblePets[0];

    const petPeriods = getPetPeriods(chosenPet.hoSoNhanNuoiId);
    const eligibleForPet = petPeriods.filter(isPeriodEligibleToSubmit);

    let selectedPeriod = null;
    if (targetPeriod && isPeriodEligibleToSubmit(targetPeriod)) {
      selectedPeriod = targetPeriod;
    } else {
      selectedPeriod = eligibleForPet[0] || null;
    }

    if (!selectedPeriod) {
      showToast(
        'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
        'warning'
      );
      return;
    }

    setReportForm({
      hoSoNhanNuoiId: chosenPet.hoSoNhanNuoiId,
      baoCaoId: selectedPeriod.id || '',
      lanBaoCao: selectedPeriod.lanBaoCao || 1,
      canNang: '',
      tinhTrangSucKhoe: 'KHOE_MANH',
      ngayThuCungMat: '',
      nguyenNhanMat: '',
      tinhTrangAnUong: '',
      tinhTrangSinhHoat: '',
      tinhTrangBenhLy: '',
      noiDungChamSoc: '',
      hinhAnhs: [],
      ghiChu: ''
    });
    setIsCreateReportOpen(true);
  };

  // Upload nhiều ảnh minh chứng cho báo cáo sau nhận nuôi
  const handleReportImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 8 - (reportForm.hinhAnhs?.length || 0));
    if (remainingSlots === 0) {
      showToast('Bạn chỉ có thể tải lên tối đa 8 ảnh cho mỗi kỳ báo cáo.', 'warning');
      e.target.value = '';
      return;
    }

    const validFiles = files.filter((file) => file.type.startsWith('image/')).slice(0, remainingSlots);
    if (validFiles.length === 0) {
      showToast('Vui lòng chọn tập tin hình ảnh hợp lệ (JPG, PNG, WEBP)', 'error');
      e.target.value = '';
      return;
    }

    setUploadingReportImg(true);
    try {
      const results = await Promise.all(
        validFiles.map(async (file) => {
          const res = await apiClient.uploadImage(file);
          return res.success ? (res.url || res.data || null) : null;
        })
      );
      const uploadedUrls = results.filter(Boolean);
      if (uploadedUrls.length > 0) {
        setReportForm((prev) => ({
          ...prev,
          hinhAnhs: [...(prev.hinhAnhs || []), ...uploadedUrls]
        }));
        showToast(
          uploadedUrls.length === 1
            ? 'Đã tải 1 ảnh minh chứng lên thành công!'
            : `Đã tải ${uploadedUrls.length} ảnh minh chứng lên thành công!`,
          'success'
        );
      }
      if (uploadedUrls.length < validFiles.length) {
        showToast('Một số ảnh chưa tải lên được, vui lòng thử lại.', 'error');
      }
    } catch (err) {
      showToast('Lỗi tải ảnh: ' + err.message, 'error');
    } finally {
      setUploadingReportImg(false);
      e.target.value = '';
    }
  };

  const handleRemoveReportImage = (indexToRemove) => {
    setReportForm((prev) => ({
      ...prev,
      hinhAnhs: (prev.hinhAnhs || []).filter((_, idx) => idx !== indexToRemove)
    }));
  };

  // Kiểm tra form trước khi mở hộp thoại xác nhận gửi báo cáo
  const handlePreSubmitReport = (e) => {
    e.preventDefault();
    if (!reportForm.hoSoNhanNuoiId) {
      showToast('Vui lòng chọn thú cưng đã nhận nuôi!', 'warning');
      return;
    }
    const targetPeriod = reports.find(
      r =>
        (reportForm.baoCaoId && String(r.id) === String(reportForm.baoCaoId)) ||
        (String(r.hoSoNhanNuoiId) === String(reportForm.hoSoNhanNuoiId) &&
          Number(r.lanBaoCao) === Number(reportForm.lanBaoCao))
    );
    if (targetPeriod) {
      const st = resolveReportPeriodStatus(targetPeriod);
      if (st === 'CHUA_DEN_HAN') {
        showToast('Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.', 'warning');
        return;
      }
      if (st === 'DA_NOP') {
        showToast(`Báo cáo Lần ${targetPeriod.lanBaoCao || 1} đã được nộp trước đó, không thể gửi lại.`, 'warning');
        return;
      }
    }

    if (reportForm.tinhTrangSucKhoe === 'QUA_DOI') {
      if (!reportForm.ngayThuCungMat) {
        showToast('Vui lòng chọn ngày thú cưng mất!', 'warning');
        return;
      }
      if (reportForm.ngayThuCungMat > getTodayVNDateInputValue()) {
        showToast('Ngày thú cưng mất không thể lớn hơn ngày hiện tại!', 'warning');
        return;
      }
      if (!reportForm.nguyenNhanMat.trim()) {
        showToast('Vui lòng nhập nguyên nhân thú cưng mất!', 'warning');
        return;
      }
    } else {
      if (!reportForm.noiDungChamSoc.trim()) {
        showToast('Vui lòng nhập nội dung báo cáo tình trạng hiện tại của thú cưng!', 'warning');
        return;
      }
      if (!reportForm.hinhAnhs || reportForm.hinhAnhs.length === 0) {
        showToast('Vui lòng tải lên ít nhất 1 hình ảnh minh chứng hiện tại của thú cưng!', 'warning');
        return;
      }
    }
    setIsConfirmSubmitReportOpen(true);
  };

  // Thực hiện gửi báo cáo lên Backend (cập nhật đúng bản ghi kỳ đã được tạo sẵn)
  const handleConfirmSubmitReport = async () => {
    setSubmittingReport(true);
    try {
      const isDeceased = reportForm.tinhTrangSucKhoe === 'QUA_DOI';
      const images = (reportForm.hinhAnhs || []).filter(Boolean);
      const payload = {
        hoSoNhanNuoiId: reportForm.hoSoNhanNuoiId,
        baoCaoId: reportForm.baoCaoId || null,
        lanBaoCao: reportForm.lanBaoCao ? Number(reportForm.lanBaoCao) : null,
        tinhTrangSucKhoe: reportForm.tinhTrangSucKhoe || 'KHOE_MANH',
        ngayThuCungMat: isDeceased ? reportForm.ngayThuCungMat : null,
        nguyenNhanMat: isDeceased ? reportForm.nguyenNhanMat.trim() : null,
        canNang: !isDeceased && reportForm.canNang ? Number(reportForm.canNang) : null,
        tinhTrangAnUong: !isDeceased ? (reportForm.tinhTrangAnUong.trim() || null) : null,
        tinhTrangSinhHoat: !isDeceased ? (reportForm.tinhTrangSinhHoat.trim() || null) : null,
        tinhTrangBenhLy: !isDeceased ? (reportForm.tinhTrangBenhLy.trim() || null) : null,
        noiDungChamSoc: !isDeceased ? reportForm.noiDungChamSoc.trim() : null,
        hinhAnhs: images,
        hinhAnh: images[0] || null,
        ghiChu: reportForm.ghiChu.trim() || null
      };

      const res = await apiClient.createPostAdoptionReport(payload);
      if (res.success) {
        setIsConfirmSubmitReportOpen(false);
        setIsCreateReportOpen(false);
        showToast(`Đã gửi báo cáo Lần ${reportForm.lanBaoCao || 1} thành công!`, 'success');
        await fetchPortalData();
        const filterRes = await apiClient.getMyFilterReports({
          hoSoNhanNuoiId: reportFilterPet !== 'ALL' ? reportFilterPet : undefined,
          page: reportCurrentPage - 1,
          size: 6
        });
        if (filterRes.success && filterRes.data) {
          setReportPageData(filterRes.data);
        }
        navigate('/tai-khoan/bao-cao');
      } else {
        setIsConfirmSubmitReportOpen(false);
        showToast(res.message || 'Không thể gửi báo cáo', 'error');
      }
    } catch (err) {
      setIsConfirmSubmitReportOpen(false);
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  const navItems = [
    {
      id: 'profile',
      label: 'Thông tin cá nhân',
      path: '/tai-khoan/thong-tin-ca-nhan',
      icon: User,
      urgentCount: 0,
      urgentTitle: ''
    },
    {
      id: 'overview',
      label: 'Tổng quan nhận nuôi',
      path: '/tai-khoan',
      icon: LayoutDashboard,
      urgentCount: 0,
      urgentTitle: ''
    },
    {
      id: 'applications',
      label: 'Đơn đăng ký nhận nuôi',
      path: '/tai-khoan/don-nhan-nuoi',
      icon: ClipboardList,
      urgentCount: stats.daDuyetApplications,
      urgentTitle: `${stats.daDuyetApplications} đơn đăng ký nhận nuôi đã duyệt`
    },
    {
      id: 'appointments',
      label: 'Lịch hẹn nhận nuôi',
      path: '/tai-khoan/lich-hen',
      icon: CalendarClock,
      urgentCount: stats.upcomingAppointments,
      urgentTitle: `${stats.upcomingAppointments} lịch hẹn đã hẹn lịch · chờ bàn giao`
    },
    {
      id: 'adopted-pets',
      label: 'Thú cưng đã nhận nuôi',
      path: '/tai-khoan/thu-cung-da-nhan',
      icon: HeartHandshake,
      urgentCount: 0,
      urgentTitle: ''
    },
    {
      id: 'reports',
      label: 'Báo cáo sau nhận nuôi',
      path: '/tai-khoan/bao-cao',
      icon: FileHeart,
      urgentCount: stats.denHanReportsCount,
      urgentTitle: `${stats.denHanReportsCount} kỳ báo cáo đến hạn`
    },
    {
      id: 'orders',
      label: 'Đơn hàng của tôi',
      path: '/tai-khoan/don-hang',
      icon: Package,
      urgentCount: stats.preparingOrdersCount + stats.pendingBundleDecisionCount,
      urgentTitle: stats.pendingBundleDecisionCount > 0
        ? `${stats.pendingBundleDecisionCount} đơn đi kèm chờ chọn phương án xử lý`
        : `${stats.preparingOrdersCount} đơn hàng đang chuẩn bị`
    }
  ];

  const navGroups = [
    {
      title: 'Tài khoản',
      items: navItems.filter((item) => item.id === 'profile')
    },
    {
      title: 'Nhận nuôi thú cưng',
      items: navItems.filter((item) =>
        ['overview', 'applications', 'appointments', 'adopted-pets', 'reports'].includes(item.id)
      )
    },
    {
      title: 'Mua sắm',
      items: navItems.filter((item) => item.id === 'orders')
    }
  ];

  const isNavActive = (itemId) => {
    if (itemId === 'applications' && currentSection === 'application-detail') return true;
    if (itemId === 'reports' && currentSection === 'report-detail') return true;
    if (itemId === 'orders' && currentSection === 'order-detail') return true;
    return currentSection === itemId;
  };

  return (
    <div className="petup-account-portal min-h-screen py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1220px] mx-auto space-y-5">
        {/* THANH TIÊU ĐỀ TÀI KHOẢN GỌN GÀNG */}
        <div className="petup-account-header px-5 py-4 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#eaf9f7] border border-[#bfeae4] text-[#082b49] font-bold text-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
              {currentUser?.anhDaiDien ? (
                <img
                  src={currentUser.anhDaiDien}
                  alt={currentUser?.hoTen || 'Avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                currentUser?.hoTen ? currentUser.hoTen.charAt(0).toUpperCase() : 'U'
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#082b49] tracking-tight truncate">
                {currentUser?.hoTen || 'Khách hàng PetUp'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-[13px] text-slate-500 mt-0.5">
                {currentUser?.email && <span className="truncate">{currentUser.email}</span>}
                {currentUser?.email && currentUser?.soDienThoai && (
                  <span className="text-slate-300 hidden sm:inline">•</span>
                )}
                {currentUser?.soDienThoai && <span>{currentUser.soDienThoai}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={fetchPortalData}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#2ba597]' : ''}`} />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/nhan-nuoi')}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-[#2ba597] hover:bg-[#238d81] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <PawPrint className="w-3.5 h-3.5" />
              <span>Nhận nuôi thú cưng</span>
            </button>
          </div>
        </div>

        {/* BỐ CỤC CHÍNH: SIDEBAR PHÂN NHÓM + NỘI DUNG */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          <aside className="petup-account-sidebar lg:col-span-3 p-2.5 lg:sticky lg:top-24">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {navGroups.map((group, gIdx) => (
                <div
                  key={group.title}
                  className={`flex lg:flex-col gap-1 ${gIdx > 0 ? 'lg:mt-2 lg:pt-2 lg:border-t lg:border-slate-100' : ''}`}
                >
                  <div className="petup-account-nav-group-title">{group.title}</div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.path)}
                        className={`petup-account-nav-btn ${active ? 'is-active' : ''}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-[#2ba597]' : 'text-slate-400'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.urgentCount > 0 && (
                          <span
                            title={item.urgentTitle}
                            className="min-w-[18px] h-[18px] px-1.5 rounded-full text-[11px] font-semibold bg-[#ff5e3a] text-white inline-flex items-center justify-center flex-shrink-0"
                          >
                            {item.urgentCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>

          {/* KHU VỰC NỘI DUNG CHÍNH */}
          <div className="petup-account-content lg:col-span-9 min-w-0 space-y-5">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-sm px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchPortalData}
                  className="h-9 px-3 rounded-lg bg-white border border-rose-200 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors flex-shrink-0"
                >
                  Thử lại
                </button>
              </div>
            )}

            {loading && currentSection !== 'profile' && currentSection !== 'application-detail' && currentSection !== 'report-detail' && currentSection !== 'order-detail' ? (
              <div className="py-16 text-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#2ba597] mx-auto mb-2" />
                <p className="text-sm text-slate-500">Đang tải dữ liệu nhận nuôi của bạn...</p>
              </div>
            ) : (
              <>
                {currentSection === 'profile' && (
                  <ProfilePage embedded showToast={showToast} />
                )}

                {/* =========================================================
                    7. TRANG TỔNG QUAN NHẬN NUÔI (OVERVIEW)
                ========================================================= */}
                {currentSection === 'overview' && (
                  <div className="space-y-6">
                    {/* 5 Thẻ số liệu tổng quan thực tế */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
                      <div
                        onClick={() => navigate('/tai-khoan/don-nhan-nuoi')}
                        className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-300 cursor-pointer transition"
                      >
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
                          <ClipboardList className="w-5 h-5" />
                        </div>
                        <p className="text-2xl font-extrabold text-slate-900">{stats.totalApplications}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">Tổng đơn đã đăng ký</p>
                      </div>

                      <div
                        onClick={() => {
                          setAppStatusFilter('CHO_DUYET');
                          navigate('/tai-khoan/don-nhan-nuoi');
                        }}
                        className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-amber-300 cursor-pointer transition"
                      >
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5">
                          <Clock className="w-5 h-5" />
                        </div>
                        <p className="text-2xl font-extrabold text-slate-900">{stats.pendingApplications}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">Đơn đang chờ xử lý</p>
                      </div>

                      <div
                        onClick={() => navigate('/tai-khoan/lich-hen')}
                        className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-indigo-300 cursor-pointer transition"
                      >
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2.5">
                          <CalendarClock className="w-5 h-5" />
                        </div>
                        <p className="text-2xl font-extrabold text-slate-900">{stats.upcomingAppointments}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">Lịch hẹn sắp tới</p>
                      </div>

                      <div
                        onClick={() => navigate('/tai-khoan/thu-cung-da-nhan')}
                        className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-teal-300 cursor-pointer transition"
                      >
                        <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-2.5">
                          <HeartHandshake className="w-5 h-5" />
                        </div>
                        <p className="text-2xl font-extrabold text-slate-900">{stats.adoptedPetsCount}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">Thú cưng đã nhận nuôi</p>
                      </div>

                      <div
                        onClick={() => {
                          setReportTab('CAN_NOP');
                          navigate('/tai-khoan/bao-cao');
                        }}
                        className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-rose-300 cursor-pointer transition col-span-2 sm:col-span-1"
                      >
                        <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2.5">
                          <FileHeart className="w-5 h-5" />
                        </div>
                        <p className="text-2xl font-extrabold text-slate-900">{stats.dueReportsCount}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">Báo cáo đến hạn cần nộp</p>
                      </div>
                    </div>

                    {/* Khu vực 1: Đơn đăng ký nhận nuôi gần đây */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="w-5 h-5 text-emerald-600" />
                          <h2 className="text-base font-bold text-slate-900">Đơn đăng ký nhận nuôi gần đây</h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('/tai-khoan/don-nhan-nuoi')}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                        >
                          <span>Xem tất cả</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {adoptions.length === 0 ? (
                        <div className="py-8 text-center space-y-3">
                          <PawPrint className="w-10 h-10 text-slate-300 mx-auto" />
                          <p className="text-xs text-slate-500">Bạn chưa gửi đơn đăng ký nhận nuôi thú cưng nào.</p>
                          <button
                            type="button"
                            onClick={() => navigate('/nhan-nuoi')}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                          >
                            Khám phá các bé đang tìm chủ
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {adoptions.slice(0, 3).map((app) => (
                            <div
                              key={app.id}
                              className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3.5">
                                <img
                                  src={app.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                  alt={app.tenThuCung}
                                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                                />
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-slate-500">
                                      {shortCode('HS', app.id)}
                                    </span>
                                    <h3 className="text-sm font-bold text-slate-900">{app.tenThuCung}</h3>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {app.loaiThuCung || 'Thú cưng'} • Ngày gửi: {formatDateVN(app.ngayGui)}
                                  </p>
                                  {app.ngayHen && app.trangThai === 'DA_DUYET' && (
                                    <p className="text-[11px] font-semibold text-indigo-700 mt-1 flex items-center gap-1">
                                      <CalendarClock className="w-3.5 h-3.5" />
                                      <span>Lịch hẹn: {formatDateTimeVN(app.ngayHen)}</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-between sm:justify-end gap-2.5">
                                <ApplicationStatusBadge status={app.trangThai} />
                                <button
                                  type="button"
                                  onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${app.id}`)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap flex-shrink-0 transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Xem chi tiết</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Grid 2 cột: Lịch hẹn sắp tới & Thú cưng đã nhận nuôi */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Khu vực 2: Lịch hẹn sắp tới */}
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2">
                            <CalendarClock className="w-5 h-5 text-indigo-600" />
                            <h2 className="text-base font-bold text-slate-900">Lịch hẹn gặp thú cưng</h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('/tai-khoan/lich-hen')}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                          >
                            <span>Chi tiết</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        {appointmentList.filter(i => i.trangThai === 'CHO_BAN_GIAO').length === 0 ? (
                          <div className="py-6 text-center text-xs text-slate-500">
                            Hiện chưa có lịch hẹn sắp tới nào đang chờ gặp thú cưng.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {appointmentList
                              .filter(i => i.trangThai === 'CHO_BAN_GIAO')
                              .slice(0, 2)
                              .map((item) => (
                                <div
                                  key={item.id || item.hoSoNhanNuoiId}
                                  className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-1.5 text-xs"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-indigo-950 text-sm">
                                      Bé {item.tenThuCung}
                                    </span>
                                    <HandoverStatusBadge status={item.trangThai} />
                                  </div>
                                  <p className="text-indigo-800 font-semibold flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>
                                      Ngày {formatDateVN(item.ngayHen)} lúc {formatTimeVN(item.ngayHen)}
                                    </span>
                                  </p>
                                  <p className="text-slate-600 flex items-start gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                                    <span>{CENTER_LOCATION}</span>
                                  </p>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>

                      {/* Khu vực 3: Thú cưng đã nhận nuôi */}
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2">
                            <HeartHandshake className="w-5 h-5 text-teal-600" />
                            <h2 className="text-base font-bold text-slate-900">Thú cưng đã nhận nuôi</h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('/tai-khoan/thu-cung-da-nhan')}
                            className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                          >
                            <span>Xem tất cả</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        {adoptedPetsList.length === 0 ? (
                          <div className="py-6 text-center text-xs text-slate-500">
                            Chưa có thú cưng nào hoàn tất thủ tục bàn giao thực tế.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {adoptedPetsList.slice(0, 2).map((pet) => {
                              const petReports = reports.filter(
                                r => String(r.hoSoNhanNuoiId) === String(pet.hoSoNhanNuoiId)
                              );
                              const followUp = getFollowUpStatus(pet.ngayBanGiaoThucTe, petReports);
                              return (
                                <div
                                  key={pet.hoSoNhanNuoiId}
                                  className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between gap-3 text-xs"
                                >
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={pet.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                      alt={pet.tenThuCung}
                                      className="w-12 h-12 rounded-xl object-cover border border-emerald-200"
                                    />
                                    <div>
                                      <h4 className="font-bold text-slate-900 text-sm">{pet.tenThuCung}</h4>
                                      <p className="text-slate-600">
                                        Bàn giao: <strong>{formatDateVN(pet.ngayBanGiaoThucTe)}</strong>
                                      </p>
                                      <p className="text-[11px] text-emerald-700 font-medium">
                                        Đã nộp {followUp.submittedCount}/3 kỳ báo cáo (90 ngày đầu)
                                      </p>
                                    </div>
                                  </div>
                                  {followUp.canReport && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenCreateReport(pet.hoSoNhanNuoiId, followUp.nextPeriod)}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition flex-shrink-0"
                                    >
                                      Gửi Lần {followUp.nextPeriod?.lanBaoCao || followUp.submittedCount + 1}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Khu vực 4: Báo cáo sau nhận nuôi gần đây */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <FileHeart className="w-5 h-5 text-rose-600" />
                          <h2 className="text-base font-bold text-slate-900">Kỳ báo cáo sau nhận nuôi (3 kỳ / 90 ngày)</h2>
                        </div>
                        <div className="flex items-center gap-2">
                          {adoptedPetsList.some(p => {
                            const pReps = reports.filter(r => String(r.hoSoNhanNuoiId) === String(p.hoSoNhanNuoiId));
                            return getFollowUpStatus(p.ngayBanGiaoThucTe, pReps).canReport;
                          }) && (
                              <button
                                type="button"
                                onClick={() => handleOpenCreateReport()}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 transition"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Gửi báo cáo theo kỳ</span>
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => navigate('/tai-khoan/bao-cao')}
                            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                          >
                            <span>Xem tất cả</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {adoptedPetsList.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">
                          Chưa có kỳ báo cáo sau nhận nuôi nào.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {adoptedPetsList.map((pet) => {
                            const petPeriods = reports
                              .filter(r => String(r.hoSoNhanNuoiId) === String(pet.hoSoNhanNuoiId))
                              .sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));
                            const followUp = getFollowUpStatus(pet.ngayBanGiaoThucTe, petPeriods);

                            return (
                              <details
                                key={pet.hoSoNhanNuoiId}
                                className="group rounded-xl border border-slate-200 bg-slate-50/40 overflow-hidden"
                              >
                                <summary className="cursor-pointer list-none p-3.5 bg-white hover:bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs select-none transition">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={pet.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                      alt={pet.tenThuCung}
                                      className="w-11 h-11 rounded-xl object-cover border border-slate-200"
                                    />
                                    <div>
                                      <h4 className="font-extrabold text-slate-900 text-sm">Bé {pet.tenThuCung}</h4>
                                      <p className="text-slate-500">
                                        Bàn giao: <strong>{formatDateVN(pet.ngayBanGiaoThucTe)}</strong> • Đã nộp: <strong className="text-emerald-700">{followUp.submittedCount}/3 lần</strong>
                                      </p>
                                    </div>
                                  </div>
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1">
                                    <span>3 lần báo cáo</span>
                                    <span className="transition-transform group-open:rotate-180">⌄</span>
                                  </span>
                                </summary>

                                <div className="p-3 border-t border-slate-200/80 space-y-2">
                                  {petPeriods.slice(0, 3).map((rep, idx) => {
                                    const lan = rep.lanBaoCao || idx + 1;
                                    const latestEval = rep.danhGias?.[0];
                                    const periodStatus = resolveReportPeriodStatus(rep);
                                    const isSubmitted = periodStatus === 'DA_NOP';
                                    const isEligible = periodStatus === 'DEN_HAN' || periodStatus === 'QUA_HAN';
                                    return (
                                      <div
                                        key={rep.id}
                                        className="ml-0 sm:ml-4 p-2.5 rounded-xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                      >
                                        <div>
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                                              Lần {lan} / 3 (+{lan * 30} ngày)
                                            </span>
                                            <ReportPeriodStatusBadge status={periodStatus} />
                                          </div>
                                          <p className="text-slate-500 mt-0.5 text-[11px]">
                                            Hạn: <strong>{formatDateVN(rep.hanBaoCao) || '—'}</strong>
                                            {isSubmitted && (rep.ngayNop || rep.ngayBaoCao) && (
                                              <span> • Đã gửi: <strong>{formatDateTimeVN(rep.ngayNop || rep.ngayBaoCao)}</strong></span>
                                            )}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-2 self-end sm:self-center">
                                          {isSubmitted ? (
                                            <>
                                              {latestEval && (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold inline-flex items-center gap-1 text-[11px]">
                                                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                                  <span>{latestEval.soSao}/5</span>
                                                </span>
                                              )}
                                              <button
                                                type="button"
                                                onClick={() => navigate(`/tai-khoan/bao-cao/${rep.id}`)}
                                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-semibold transition"
                                              >
                                                Chi tiết
                                              </button>
                                            </>
                                          ) : isEligible ? (
                                            <button
                                              type="button"
                                              onClick={() => handleOpenCreateReport(rep.hoSoNhanNuoiId, rep)}
                                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition"
                                            >
                                              Gửi Lần {lan}
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                showToast(
                                                  'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
                                                  'warning'
                                                )
                                              }
                                              className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-400 font-semibold cursor-not-allowed"
                                            >
                                              Chưa đến hạn
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </details>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* =========================================================
                    1. TRANG DANH SÁCH ĐƠN ĐĂNG KÝ NHẬN NUÔI (APPLICATIONS)
                ========================================================= */}
                {currentSection === 'applications' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <ClipboardList className="w-5 h-5 text-emerald-600" />
                        <span>Đơn đăng ký nhận nuôi</span>
                      </h2>
                    </div>

                    {/* Các phần (Tabs) phân loại đơn đăng ký nhận nuôi theo đúng thứ tự TrangThaiNhanNuoi */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
                      {[
                        {
                          id: 'ALL',
                          label: 'Tất cả đơn',
                          count: stats.totalApplications,
                          isUrgent: false
                        },
                        {
                          id: 'CHO_DUYET',
                          label: 'Chờ duyệt',
                          count: stats.choDuyetApplications,
                          isUrgent: false
                        },
                        {
                          id: 'DA_DUYET',
                          label: 'Đã duyệt',
                          count: stats.daDuyetApplications,
                          isUrgent: true
                        },
                        {
                          id: 'TU_CHOI',
                          label: 'Từ chối',
                          count: stats.tuChoiApplications,
                          isUrgent: false
                        },
                        {
                          id: 'DA_BAN_GIAO',
                          label: 'Đã bàn giao',
                          count: stats.daBanGiaoApplications,
                          isUrgent: false
                        },
                        {
                          id: 'DA_HUY',
                          label: 'Đã hủy',
                          count: stats.daHuyApplications,
                          isUrgent: false
                        }
                      ].map((tab) => {
                        const isActive = appStatusFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setAppStatusFilter(tab.id)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${isActive
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                          >
                            <span>{tab.label}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold leading-none ${tab.isUrgent && tab.count > 0
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-white text-slate-600'
                                }`}
                            >
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Thanh tìm kiếm đơn đăng ký (đã bỏ dropdown trạng thái trùng lặp với các tab phía trên) */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={appSearch}
                          onChange={(e) => setAppSearch(e.target.value)}
                          placeholder="Tìm theo tên thú cưng, loài hoặc mã đơn..."
                          className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                        {appSearch && (
                          <button
                            type="button"
                            onClick={() => setAppSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      {(appSearch || appStatusFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={handleResetAppFilters}
                          className="h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap flex-shrink-0 transition"
                          title="Xóa bộ lọc"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Đặt lại</span>
                        </button>
                      )}
                    </div>

                    {/* Danh sách đơn hoặc Empty state */}
                    {appLoading ? (
                      <div className="py-14 text-center space-y-2 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                        <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mx-auto" />
                        <p className="text-xs font-semibold text-slate-600">Đang tải danh sách đơn nhận nuôi...</p>
                      </div>
                    ) : adoptions.length === 0 && !appSearch ? (
                      <div className="py-14 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                          <PawPrint className="w-7 h-7" />
                        </div>
                        <h3 className="text-base font-bold text-slate-800">
                          Bạn chưa có đơn đăng ký nhận nuôi nào
                        </h3>
                        <button
                          type="button"
                          onClick={() => navigate('/nhan-nuoi')}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
                        >
                          <PawPrint className="w-4 h-4" />
                          <span>Tìm thú cưng nhận nuôi</span>
                        </button>
                      </div>
                    ) : adoptionsList.length === 0 ? (
                      <div className="py-12 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-sm font-bold text-slate-700">
                          {appStatusFilter === 'CHO_DUYET'
                            ? 'Hiện không có đơn đăng ký nào đang ở trạng thái Chờ duyệt'
                            : 'Không tìm thấy đơn đăng ký phù hợp'}
                        </p>
                        <p className="text-xs text-slate-500">
                          Bạn có thể chuyển sang tab khác để xem các đơn đã duyệt, đã bàn giao hoặc tất cả đơn của mình.
                        </p>
                        <button
                          type="button"
                          onClick={handleResetAppFilters}
                          className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 mx-auto transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Xem tất cả đơn đăng ký ({stats.totalApplications})</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {adoptionsList.map((app) => {
                          const isPriority = app.trangThai === 'DA_DUYET';
                          return (
                            <div
                              key={app.id}
                              className={`p-4 sm:p-5 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${isPriority
                                ? 'bg-amber-50/55 border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400 shadow-xs font-semibold text-slate-900'
                                : 'border-slate-200/90 hover:border-emerald-300 bg-white shadow-2xs'
                                }`}
                            >
                              <div className="flex items-start gap-4 min-w-0 flex-1">
                                <img
                                  src={app.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                  alt={app.tenThuCung}
                                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 flex-shrink-0"
                                />
                                <div className="space-y-1.5 min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`px-2 py-0.5 rounded font-mono text-xs ${isPriority
                                        ? 'bg-amber-100 text-slate-950 font-extrabold'
                                        : 'bg-slate-100 text-slate-700 font-bold'
                                        }`}
                                      title={`Mã đầy đủ: ${app.id}`}
                                    >
                                      {shortCode('HS', app.id)}
                                    </span>
                                    <h3 className={`text-base ${isPriority ? 'font-extrabold text-slate-950' : 'font-bold text-slate-900'}`}>
                                      {app.tenThuCung || 'Thú cưng PetUp'}
                                    </h3>
                                  </div>

                                  <div className={`flex flex-wrap items-center gap-2 text-xs ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                                    <span className={`${isPriority ? 'font-bold' : 'font-medium'} text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200`}>
                                      {app.loaiThuCung || 'Chó/Mèo'}
                                    </span>
                                    <span>• {formatGioiTinh(app.gioiTinhThuCung)}</span>
                                    <span>• {formatNhomTuoi(app.nhomTuoiThuCung)}</span>
                                    {app.canNangThuCung && (
                                      <span>• {app.canNangThuCung} kg</span>
                                    )}
                                  </div>

                                  <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-0.5 ${isPriority ? 'font-semibold text-slate-800' : 'text-slate-500'}`}>
                                    <span className="flex items-center gap-1">
                                      <Calendar className={`w-3.5 h-3.5 ${isPriority ? 'text-amber-600' : 'text-slate-400'}`} />
                                      Ngày gửi: <strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-slate-700'}>{formatDateTimeVN(app.ngayGui)}</strong>
                                    </span>
                                    {app.ngayHen && (
                                      <span className="flex items-center gap-1 text-indigo-700 font-bold">
                                        <CalendarClock className="w-3.5 h-3.5" />
                                        Lịch hẹn: {formatDateTimeVN(app.ngayHen)}
                                      </span>
                                    )}
                                    {app.trangThai === 'DA_BAN_GIAO' && app.ngayBanGiaoThucTe && (
                                      <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Bàn giao: {formatDateTimeVN(app.ngayBanGiaoThucTe)}
                                      </span>
                                    )}
                                  </div>

                                  {app.trangThai === 'TU_CHOI' && app.lyDoHuy && (
                                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg mt-1">
                                      <strong>Lý do từ chối:</strong> {app.lyDoHuy}
                                    </p>
                                  )}
                                  {app.trangThai === 'DA_HUY' && app.lyDoHuy && (
                                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg mt-1">
                                      <strong>Lý do hủy:</strong> {app.lyDoHuy}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-2.5 flex-shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <ApplicationStatusBadge status={app.trangThai} />
                                  {app.trangThai === 'DA_DUYET' && app.trangThaiBanGiao === 'CHO_BAN_GIAO' && (
                                    <HandoverStatusBadge status={app.trangThaiBanGiao} />
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  {app.trangThai === 'CHO_DUYET' && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenCancelAdoption(app)}
                                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition"
                                    >
                                      <Ban className="w-3.5 h-3.5 flex-shrink-0" />
                                      <span>Hủy đơn</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${app.id}`)}
                                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 shadow-xs transition"
                                  >
                                    <Eye className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span>Xem chi tiết</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        <AccountPagination
                          currentPage={appCurrentPage}
                          totalPages={appPageData.totalPages || 0}
                          totalElements={appPageData.totalElements || 0}
                          onPageChange={setAppCurrentPage}
                          label="đơn đăng ký"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* =========================================================
                    2. TRANG CHI TIẾT ĐƠN ĐĂNG KÝ NHẬN NUÔI (APPLICATION DETAIL)
                ========================================================= */}
                {currentSection === 'application-detail' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => navigate('/tai-khoan/don-nhan-nuoi')}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Quay lại danh sách đơn đăng ký</span>
                      </button>
                    </div>

                    {detailLoading ? (
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                        <p className="text-sm font-medium">Đang tải chi tiết đơn đăng ký và phiếu khảo sát...</p>
                      </div>
                    ) : detailError && !surveyDetail && !selectedAppFallback ? (
                      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
                        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
                        <h3 className="text-base font-bold text-slate-800">Không thể mở chi tiết đơn nhận nuôi</h3>
                        <p className="text-xs text-slate-500">{detailError}</p>
                        <button
                          type="button"
                          onClick={() => navigate('/tai-khoan/don-nhan-nuoi')}
                          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                        >
                          Về danh sách đơn của tôi
                        </button>
                      </div>
                    ) : (
                      (() => {
                        const status = surveyDetail?.trangThaiHoSo || selectedAppFallback?.trangThai || 'CHO_DUYET';
                        const appId = surveyDetail?.hoSoNhanNuoiId || selectedAppFallback?.id || params.id;
                        const ngayGui = surveyDetail?.ngayGui || selectedAppFallback?.ngayGui;
                        const ngayDuyet = surveyDetail?.ngayDuyet || selectedAppFallback?.ngayDuyet;
                        const lyDoHuy = surveyDetail?.lyDoHuy || selectedAppFallback?.lyDoHuy;
                        const lyDo = surveyDetail?.lyDoNhanNuoi || selectedAppFallback?.lyDo;
                        const ngayHen = surveyDetail?.ngayHen || selectedAppFallback?.ngayHen;
                        const ghiChuHen = surveyDetail?.ghiChuHen || selectedAppFallback?.ghiChuHen;
                        const trangThaiBanGiao = surveyDetail?.trangThaiBanGiao || selectedAppFallback?.trangThaiBanGiao;
                        const ngayBanGiaoThucTe = surveyDetail?.ngayBanGiaoThucTe || selectedAppFallback?.ngayBanGiaoThucTe;
                        const ghiChuBanGiao = surveyDetail?.ghiChuBanGiao || selectedAppFallback?.ghiChuBanGiao;
                        const duongDanAnhBanGiao = surveyDetail?.duongDanAnhBanGiao || selectedAppFallback?.duongDanAnhBanGiao;
                        const tenNguoiBanGiao = surveyDetail?.tenNguoiBanGiao || selectedAppFallback?.tenNguoiBanGiao || surveyDetail?.tenNguoiDuyet || selectedAppFallback?.tenNguoiDuyet;

                        const petInfo = {
                          id: surveyDetail?.thuCung?.id || selectedAppFallback?.thuCungId,
                          tenThuCung: surveyDetail?.thuCung?.tenThuCung || selectedAppFallback?.tenThuCung,
                          loai: surveyDetail?.thuCung?.loai || selectedAppFallback?.loaiThuCung,
                          gioiTinh: surveyDetail?.thuCung?.gioiTinh || selectedAppFallback?.gioiTinhThuCung,
                          nhomTuoi: surveyDetail?.thuCung?.nhomTuoi || selectedAppFallback?.nhomTuoiThuCung,
                          canNang: surveyDetail?.thuCung?.canNang ?? selectedAppFallback?.canNangThuCung,
                          hinhAnh: surveyDetail?.thuCung?.hinhAnh || selectedAppFallback?.hinhAnhThuCung,
                          diaChiCuuHo: surveyDetail?.thuCung?.diaChiCuuHo || selectedAppFallback?.diaChiCuuHoThuCung
                        };

                        const surveyItems = surveyDetail?.danhSachKhaoSat || surveyDetail?.cauHoiTraLoiList || [];
                        const followUp = getFollowUpStatus(ngayBanGiaoThucTe);

                        return (
                          <div className="space-y-6">
                            {/* Header chi tiết đơn */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-extrabold">
                                      Mã đơn: {shortCode('HS', appId)}
                                    </span>
                                    <ApplicationStatusBadge status={status} />
                                    {status === 'DA_DUYET' && trangThaiBanGiao === 'CHO_BAN_GIAO' && (
                                      <HandoverStatusBadge status={trangThaiBanGiao} />
                                    )}
                                  </div>
                                  <h2 className="text-xl font-extrabold text-slate-900 mt-2">
                                    Hồ sơ đăng ký nhận nuôi bé {petInfo.tenThuCung}
                                  </h2>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    Thời gian gửi đơn: <strong className="text-slate-700">{formatDateTimeVN(ngayGui)}</strong>
                                    {surveyDetail?.ngayHoanThanh && (
                                      <span> • Hoàn thành khảo sát: <strong className="text-slate-700">{formatDateTimeVN(surveyDetail.ngayHoanThanh)}</strong></span>
                                    )}
                                  </p>
                                </div>

                                {status === 'CHO_DUYET' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenCancelAdoption({
                                        id: appId,
                                        trangThai: status,
                                        tenThuCung: petInfo.tenThuCung
                                      })
                                    }
                                    className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition self-start"
                                  >
                                    <Ban className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span>Hủy đơn đăng ký</span>
                                  </button>
                                )}

                                {status === 'DA_BAN_GIAO' && followUp.canReport && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenCreateReport(appId)}
                                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition self-start"
                                  >
                                    <FileHeart className="w-4 h-4" />
                                    <span>Gửi báo cáo tình trạng thú cưng</span>
                                  </button>
                                )}
                              </div>

                              {/* Thông báo hướng dẫn theo từng trạng thái đơn */}
                              {status === 'CHO_DUYET' && (
                                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 text-xs">
                                  <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                  <div className="space-y-1">
                                    <h4 className="font-bold text-sm">Đơn đăng ký đang chờ xét duyệt</h4>
                                    <p className="leading-relaxed">
                                      Trung tâm đang xem xét hồ sơ của bạn. Kết quả và lịch hẹn sẽ được cập nhật tại đây.
                                    </p>
                                  </div>
                                </div>
                              )}

                              {status === 'DA_DUYET' && (
                                <div className="space-y-3">
                                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 flex items-start gap-3 text-xs">
                                    <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                    <div className="space-y-1.5 flex-1">
                                      <h4 className="font-bold text-sm text-blue-900">
                                        Đơn đăng ký nhận nuôi đã được duyệt
                                      </h4>
                                      {ngayHen ? (
                                        <div className="mt-2 p-3 rounded-xl bg-white border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                          <div>
                                            <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                                              <CalendarClock className="w-4 h-4 text-indigo-600" />
                                              <span>Lịch hẹn: {formatDateTimeVN(ngayHen)}</span>
                                            </p>
                                            <p className="text-slate-600 mt-0.5">Địa điểm: {CENTER_LOCATION}</p>
                                            {ghiChuHen && (
                                              <p className="text-slate-600 mt-0.5">Ghi chú: <em>{ghiChuHen}</em></p>
                                            )}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => navigate('/tai-khoan/lich-hen')}
                                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition flex-shrink-0"
                                          >
                                            Xem lịch hẹn
                                          </button>
                                        </div>
                                      ) : (
                                        <p className="text-blue-800">
                                          Trung tâm đang sắp xếp lịch hẹn đón bé cho bạn.
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {/* MUA SẢN PHẨM ĐI KÈM NHẬN NUÔI (CHỈ HIỂN THỊ KHI ĐƠN ĐÃ DUYỆT VÀ CHƯA BÀN GIAO) */}
                                  {(() => {
                                    const linkedBundleOrder = orders.find(
                                      (o) => String(o.hoSoNhanNuoiId) === String(appId) && o.trangThai !== 'DA_HUY'
                                    );
                                    if (linkedBundleOrder) {
                                      return (
                                        <div className="p-4 rounded-2xl bg-teal-50/80 border border-teal-200 text-xs space-y-2.5">
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 font-extrabold text-teal-950 text-sm">
                                              <ShoppingBag className="w-4 h-4 text-teal-600" />
                                              <span>Đơn mua sản phẩm đi kèm ({shortCode('DH', linkedBundleOrder.id)})</span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <PaymentStatusBadge status={linkedBundleOrder.trangThaiThanhToan} />
                                              <OrderStatusBadge
                                                status={linkedBundleOrder.trangThai}
                                                phuongThucNhan={linkedBundleOrder.phuongThucNhan}
                                              />
                                            </div>
                                          </div>
                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3 rounded-xl border border-teal-100">
                                            <div className="space-y-0.5 text-slate-600">
                                              <p>
                                                Hình thức nhận: <strong className="text-teal-800">Nhận tại cửa hàng cùng bé {petInfo.tenThuCung}</strong> (0 ₫ ship)
                                                Hình thức nhận: <strong className="text-teal-800">Nhận tại cửa hàng cùng bé {petInfo.tenThuCung}</strong>
                                              </p>
                                              <p>
                                                Tổng tiền: <strong className="text-emerald-700 text-sm">{Number(linkedBundleOrder.tongTien || 0).toLocaleString('vi-VN')} ₫</strong>
                                              </p>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => navigate(`/tai-khoan/don-hang/${linkedBundleOrder.id}`)}
                                              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center justify-center gap-1.5 flex-shrink-0 transition"
                                            >
                                              <Eye className="w-4 h-4" />
                                              <span>
                                                {['CHUYEN_KHOAN', 'VN_PAY'].includes(linkedBundleOrder.phuongThucThanhToan) && linkedBundleOrder.trangThaiThanhToan === 'CHUA_THANH_TOAN'
                                                  ? 'Thanh toán NCB ngay'
                                                  : 'Xem đơn mua kèm'}
                                              </span>
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    }

                                    return (
                                      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                        <div className="flex items-start gap-3">
                                          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                                            <ShoppingBag className="w-5 h-5" />
                                          </div>
                                          <div className="space-y-0.5">
                                            <h4 className="font-extrabold text-sm text-emerald-950">
                                              Chuẩn bị sản phẩm đi kèm cho bé {petInfo.tenThuCung}
                                            </h4>
                                            <p className="text-emerald-800 leading-relaxed">
                                              Chọn sẵn thức ăn, phụ kiện, sữa tắm... để <strong>nhận trực tiếp tại cửa hàng cùng thú cưng</strong> (miễn phí vận chuyển, hỗ trợ thanh toán ngân hàng NCB).
                                              Chọn sẵn thức ăn, phụ kiện và vật dụng cần thiết để <strong>nhận trực tiếp tại cửa hàng cùng bé</strong>.
                                            </p>
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${appId}/mua-kem`)}
                                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-xs transition flex-shrink-0"
                                        >
                                          <ShoppingCart className="w-4 h-4" />
                                          <span>Mua sản phẩm đi kèm</span>
                                        </button>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}

                              {status === 'TU_CHOI' && (
                                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3 text-xs">
                                  <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                                  <div className="space-y-1">
                                    <h4 className="font-bold text-sm text-rose-900">
                                      Đơn đăng ký chưa được chấp thuận
                                    </h4>
                                    <p className="leading-relaxed text-rose-800">
                                      <strong>Lý do:</strong> {lyDoHuy || 'Hồ sơ chưa phù hợp với điều kiện nhận nuôi hiện tại.'}
                                    </p>
                                    {ngayDuyet && (
                                      <p className="text-[11px] text-rose-600">
                                        Phản hồi lúc: {formatDateTimeVN(ngayDuyet)}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}

                              {status === 'DA_HUY' && (
                                <div className="space-y-3">
                                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3 text-xs">
                                    <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                      <h4 className="font-bold text-sm text-rose-900">
                                        {!(surveyDetail?.tenNguoiDuyet || selectedAppFallback?.tenNguoiDuyet)
                                          ? 'Bạn đã hủy đơn đăng ký nhận nuôi'
                                          : 'Đơn đăng ký nhận nuôi đã bị hủy'}
                                      </h4>
                                      <p className="leading-relaxed text-rose-800">
                                        <strong>Lý do hủy:</strong> {lyDoHuy || 'Đơn đăng ký nhận nuôi đã bị hủy.'}
                                      </p>
                                    </div>
                                  </div>

                                  {(() => {
                                    const pendingOrder = orders.find(
                                      (o) => String(o.hoSoNhanNuoiId) === String(appId) && Boolean(o.canChonPhuongAnXuLy)
                                    );
                                    if (!pendingOrder) return null;
                                    return (
                                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                        <div className="space-y-1">
                                          <div className="flex items-center gap-1.5 font-extrabold text-sm text-amber-900">
                                            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                                            <span>Đơn hàng đi kèm {shortCode('DH', pendingOrder.id)} cần chọn phương án xử lý</span>
                                          </div>
                                          <p className="text-amber-800 leading-relaxed">
                                            Vì đơn nhận nuôi đã bị hủy, bạn có thể chọn <strong>Hủy đơn hàng</strong>, <strong>Tiếp tục nhận tại cửa hàng</strong> hoặc <strong>Giao hàng tận nơi</strong> (đơn sẽ chuyển thành đơn lẻ).
                                          </p>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenBundleActionModal(pendingOrder)}
                                          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs transition flex-shrink-0 self-start sm:self-center"
                                        >
                                          Chọn phương án xử lý
                                        </button>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}

                              {/* Thông tin bàn giao thú cưng */}
                              {status === 'DA_BAN_GIAO' && ngayBanGiaoThucTe && (
                                <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-3 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/70 pb-2.5">
                                    <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-sm">
                                      <HeartHandshake className="w-5 h-5 text-emerald-600" />
                                      <span>Thông tin bàn giao thú cưng</span>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[11px]">
                                      Đã bàn giao
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-700">
                                    <div className="p-3 rounded-xl bg-white border border-emerald-100">
                                      <span className="text-slate-400 block text-[11px]">Ngày bàn giao:</span>
                                      <strong className="text-emerald-900 text-xs">{formatDateTimeVN(ngayBanGiaoThucTe)}</strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white border border-emerald-100">
                                      <span className="text-slate-400 block text-[11px]">Nhân viên phụ trách:</span>
                                      <strong className="text-slate-800 text-xs">{tenNguoiBanGiao || 'Nhân viên PetUp'}</strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white border border-emerald-100">
                                      <span className="text-slate-400 block text-[11px]">Hạn báo cáo định kỳ:</span>
                                      <strong className="text-slate-800 text-xs">
                                        {followUp.isDeceased
                                          ? 'Đã kết thúc theo dõi'
                                          : followUp.completedAllThree
                                            ? `Đến ${followUp.deadlineStr} (Đã hoàn tất 3/3 kỳ)`
                                            : followUp.expired
                                              ? `Đến ${followUp.deadlineStr} (Đã nộp ${followUp.submittedCount}/3 kỳ)`
                                              : `Đến ${followUp.deadlineStr} (${followUp.submittedCount}/3 kỳ · còn ${followUp.daysLeft} ngày)`}
                                      </strong>
                                    </div>
                                  </div>

                                  {ghiChuBanGiao && (
                                    <p className="text-slate-700 bg-white p-3 rounded-xl border border-emerald-100">
                                      <strong>Ghi chú:</strong> {ghiChuBanGiao}
                                    </p>
                                  )}

                                  {duongDanAnhBanGiao && (
                                    <div>
                                      <span className="text-[11px] font-semibold text-emerald-900 block mb-1">
                                        Hình ảnh bàn giao:
                                      </span>
                                      <img
                                        src={duongDanAnhBanGiao}
                                        alt="Ảnh bàn giao"
                                        onClick={() => setPreviewImage({ url: duongDanAnhBanGiao, title: `Ảnh bàn giao bé ${petInfo.tenThuCung}` })}
                                        className="h-36 w-auto rounded-xl object-cover border border-emerald-200 cursor-pointer hover:opacity-90 transition"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Thông tin thú cưng & Lý do đăng ký */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start gap-4">
                                  <img
                                    src={petInfo.hinhAnh || FALLBACK_PET_IMAGE}
                                    alt={petInfo.tenThuCung}
                                    className="w-24 h-24 rounded-2xl object-cover border border-slate-200 flex-shrink-0"
                                  />
                                  <div className="space-y-1 text-xs">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                      Thông tin thú cưng
                                    </span>
                                    <h3 className="text-base font-extrabold text-slate-900">{petInfo.tenThuCung}</h3>
                                    <p className="text-slate-600">Loài: <strong>{petInfo.loai || 'Chó/Mèo'}</strong></p>
                                    <p className="text-slate-600">Giới tính: <strong>{formatGioiTinh(petInfo.gioiTinh)}</strong></p>
                                    <p className="text-slate-600">Nhóm tuổi: <strong>{formatNhomTuoi(petInfo.nhomTuoi)}</strong></p>
                                    {petInfo.canNang && (
                                      <p className="text-slate-600">Cân nặng: <strong>{petInfo.canNang} kg</strong></p>
                                    )}
                                  </div>
                                </div>

                                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                                    Lý do mong muốn nhận nuôi của bạn
                                  </span>
                                  <p className="text-slate-800 italic bg-white p-3 rounded-xl border border-slate-200/80 leading-relaxed">
                                    "{lyDo || 'Mong muốn mang lại mái ấm yêu thương cho bé'}"
                                  </p>
                                  <div className="pt-1 flex flex-wrap justify-between text-[11px] text-slate-500">
                                    <span>Người đăng ký: <strong className="text-slate-700">{surveyDetail?.nguoiDangKy?.hoTen || currentUser?.hoTen}</strong></span>
                                    <span>SĐT: <strong className="text-slate-700">{surveyDetail?.nguoiDangKy?.soDienThoai || currentUser?.soDienThoai}</strong></span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* NỘI DUNG PHIẾU KHẢO SÁT NHẬN NUÔI ĐÃ GỬI */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                                <div className="flex items-center gap-2">
                                  <FileText className="w-5 h-5 text-emerald-600" />
                                  <h3 className="text-base font-extrabold text-slate-900">
                                    Phiếu khảo sát nhận nuôi
                                  </h3>
                                </div>
                                {surveyDetail?.ngayHoanThanh && (
                                  <span className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-lg font-medium">
                                    Gửi lúc: {formatDateTimeVN(surveyDetail.ngayHoanThanh)}
                                  </span>
                                )}
                              </div>

                              {surveyItems.length === 0 ? (
                                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                                  Hồ sơ này không có câu trả lời khảo sát chi tiết đính kèm.
                                </div>
                              ) : (
                                <div className="space-y-3.5">
                                  {surveyItems.map((item, idx) => {
                                    const hasText = Boolean(item.cauTraLoi && String(item.cauTraLoi).trim() !== '');
                                    const hasImage = Boolean(item.duongDanAnh && String(item.duongDanAnh).trim() !== '');

                                    return (
                                      <div
                                        key={item.cauHoiId || idx}
                                        className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/40 space-y-2.5 text-xs"
                                      >
                                        <div className="flex items-start justify-between gap-3">
                                          <h4 className="font-bold text-slate-900 leading-relaxed">
                                            <span className="text-emerald-700 mr-1.5">Câu {idx + 1}:</span>
                                            {item.noiDungCauHoi}
                                          </h4>
                                          <div className="flex items-center gap-1.5 flex-shrink-0">
                                            {item.batBuocMinhChung && (
                                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold inline-flex items-center gap-1">
                                                <Camera className="w-3 h-3" />
                                                Có ảnh minh chứng
                                              </span>
                                            )}
                                            {item.batBuoc ? (
                                              <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                                Bắt buộc
                                              </span>
                                            ) : (
                                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px]">
                                                Tùy chọn
                                              </span>
                                            )}
                                          </div>
                                        </div>

                                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-slate-800 font-medium leading-relaxed">
                                          {hasText ? item.cauTraLoi : <span className="text-slate-400 italic">Không nhập văn bản</span>}
                                        </div>

                                        {hasImage && (
                                          <div className="pt-1">
                                            <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 mb-1.5">
                                              <Camera className="w-3.5 h-3.5 text-emerald-600" />
                                              Hình ảnh minh chứng đã tải lên:
                                            </span>
                                            <div
                                              onClick={() =>
                                                setPreviewImage({
                                                  url: item.duongDanAnh,
                                                  title: `Câu ${idx + 1}: ${item.noiDungCauHoi}`
                                                })
                                              }
                                              className="relative group inline-block rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs cursor-pointer"
                                            >
                                              <img
                                                src={item.duongDanAnh}
                                                alt={`Minh chứng câu ${idx + 1}`}
                                                className="h-36 w-auto max-w-xs object-cover group-hover:scale-105 transition-transform duration-200"
                                              />
                                              <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <span className="px-2.5 py-1 rounded-lg bg-white text-slate-900 font-bold text-[11px] flex items-center gap-1 shadow">
                                                  <ZoomIn className="w-3.5 h-3.5 text-emerald-600" />
                                                  Phóng to ảnh
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}

                {/* =========================================================
                    3. TRANG LỊCH HẸN GẶP THÚ CƯNG (APPOINTMENTS)
                ========================================================= */}
                {currentSection === 'appointments' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <CalendarClock className="w-5 h-5 text-indigo-600" />
                        <span>Lịch hẹn nhận nuôi</span>
                      </h2>
                    </div>

                    {/* Các tab lọc lịch hẹn (Ưu tiên Đã hẹn lịch · Chờ bàn giao lên đầu) */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: 'ALL', label: 'Tất cả', count: appointmentList.length, isUrgent: false },
                          { id: 'UPCOMING', label: 'Sắp tới', count: stats.upcomingAppointments, isUrgent: true },
                          { id: 'PAST', label: 'Đã bàn giao', count: stats.pastAppointments, isUrgent: false },
                          { id: 'CANCELLED', label: 'Đã hủy', count: stats.cancelledAppointments, isUrgent: false }
                        ].map((tab) => {
                          const isActive = appointmentTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setAppointmentTab(tab.id);
                                setHandoverStatusFilter('ALL');
                              }}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${isActive
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                              <span>{tab.label}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold leading-none ${tab.isUrgent && tab.count > 0
                                  ? 'bg-rose-600 text-white shadow-2xs'
                                  : isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-white text-slate-600'
                                  }`}
                              >
                                {tab.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        {(appointmentTab !== 'ALL' || handoverStatusFilter !== 'ALL') && (
                          <button
                            type="button"
                            onClick={handleResetHandoverFilters}
                            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition"
                            title="Xem tất cả lịch hẹn"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Đặt lại</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {handoverLoading ? (
                      <div className="py-14 text-center space-y-2 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                        <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mx-auto" />
                        <p className="text-xs font-semibold text-slate-600">Đang tải danh sách lịch hẹn & bàn giao...</p>
                      </div>
                    ) : appointmentsList.length === 0 ? (
                      <div className="py-12 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                        <CalendarClock className="w-10 h-10 text-slate-300 mx-auto" />
                        <p className="text-sm font-bold text-slate-700">
                          {appointmentTab === 'UPCOMING'
                            ? 'Hiện chưa có lịch hẹn sắp tới nào'
                            : 'Chưa có lịch hẹn nào phù hợp'}
                        </p>
                        {appointmentList.length > 0 && appointmentTab !== 'ALL' && (
                          <button
                            type="button"
                            onClick={() => {
                              setAppointmentTab('ALL');
                              setHandoverStatusFilter('ALL');
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 mx-auto transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem tất cả lịch hẹn ({appointmentList.length})</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {appointmentsList.map((item) => {
                          const isPriority = item.trangThai === 'CHO_BAN_GIAO';
                          return (
                            <div
                              key={item.id || item.hoSoNhanNuoiId}
                              className={`p-5 rounded-2xl border transition flex flex-col md:flex-row justify-between gap-4 ${isPriority
                                ? 'bg-amber-50/55 border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400 shadow-xs font-semibold text-slate-900'
                                : 'border-slate-200/90 hover:border-indigo-300 bg-white shadow-2xs'
                                }`}
                            >
                              <div className="flex items-start gap-4 min-w-0 flex-1">
                                <img
                                  src={item.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                  alt={item.tenThuCung}
                                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 flex-shrink-0"
                                />
                                <div className="space-y-1.5 text-xs min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded font-mono ${isPriority ? 'bg-amber-100 text-slate-950 font-extrabold' : 'bg-slate-100 text-slate-700 font-bold'}`}>
                                      {shortCode('HS', item.hoSoNhanNuoiId)}
                                    </span>
                                    <h3 className={`text-base ${isPriority ? 'font-extrabold text-slate-950' : 'font-bold text-slate-900'}`}>
                                      Bé {item.tenThuCung}
                                    </h3>
                                    <HandoverStatusBadge status={item.trangThai} />
                                  </div>

                                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pt-1 ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                                    <p className="flex items-center gap-1.5">
                                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>Ngày hẹn: <strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-indigo-950'}>{formatDateVN(item.ngayHen)}</strong></span>
                                    </p>
                                    <p className="flex items-center gap-1.5">
                                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>Giờ hẹn: <strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-indigo-950'}>{formatTimeVN(item.ngayHen)}</strong></span>
                                    </p>
                                    <p className="flex items-start gap-1.5 sm:col-span-2">
                                      <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                                      <span>Địa điểm: <strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-slate-800'}>{CENTER_LOCATION}</strong></span>
                                    </p>
                                  </div>

                                  {(item.ghiChuHen || item.ghiChu) && (
                                    <div className={`p-2.5 rounded-xl border mt-1 ${isPriority ? 'bg-white/90 border-amber-200 text-slate-900 font-semibold' : 'bg-slate-50 border-slate-200/80 text-slate-700'}`}>
                                      <strong>Ghi chú:</strong> {item.ghiChuHen || item.ghiChu}
                                    </div>
                                  )}

                                  {item.trangThai === 'DA_BAN_GIAO' && item.ngayBanGiaoThucTe && (
                                    <p className="text-emerald-700 font-semibold flex items-center gap-1 pt-0.5">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Bàn giao: {formatDateTimeVN(item.ngayBanGiaoThucTe)}</span>
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex sm:flex-row md:flex-col items-end justify-end gap-2 flex-shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => setSelectedAppointmentModal(item)}
                                  className="px-3.5 py-2 rounded-xl bg-[#eaf9f7] hover:bg-[#2ba597] text-[#082b49] hover:text-white border border-[#bfeae4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition"
                                >
                                  <Eye className="w-3.5 h-3.5 flex-shrink-0" />
                                  <span>Chi tiết</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${item.hoSoNhanNuoiId}`)}
                                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold whitespace-nowrap flex-shrink-0 transition"
                                >
                                  Xem đơn
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        <AccountPagination
                          currentPage={handoverCurrentPage}
                          totalPages={handoverPageData.totalPages || 0}
                          totalElements={handoverPageData.totalElements || 0}
                          onPageChange={setHandoverCurrentPage}
                          label="lịch hẹn"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* =========================================================
                    4. TRANG THÔNG TIN BÀN GIAO & THÚ CƯNG ĐÃ NHẬN NUÔI (ADOPTED PETS)
                ========================================================= */}
                {currentSection === 'adopted-pets' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <HeartHandshake className="w-5 h-5 text-emerald-600" />
                        <span>Thú cưng đã nhận nuôi</span>
                      </h2>
                    </div>

                    {adoptedPetsList.length === 0 ? (
                      <div className="py-14 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                        <HeartHandshake className="w-10 h-10 text-slate-300 mx-auto" />
                        <h3 className="text-sm font-bold text-slate-800">
                          Chưa có thú cưng đã nhận nuôi
                        </h3>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {adoptedPetsList.map((pet) => {
                          const petReports = reports
                            .filter(r => String(r.hoSoNhanNuoiId) === String(pet.hoSoNhanNuoiId))
                            .sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));
                          const followUp = getFollowUpStatus(pet.ngayBanGiaoThucTe, petReports);

                          return (
                            <div
                              key={pet.hoSoNhanNuoiId}
                              className="p-5 rounded-2xl border border-emerald-200/80 bg-emerald-50/20 space-y-4"
                            >
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-emerald-100 pb-4">
                                <div className="flex items-center gap-4">
                                  <img
                                    src={pet.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                    alt={pet.tenThuCung}
                                    className="w-20 h-20 rounded-2xl object-cover border border-emerald-200 flex-shrink-0"
                                  />
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                        Đã nhận nuôi
                                      </span>
                                      <span className="font-mono text-xs font-bold text-slate-500">
                                        {shortCode('HS', pet.hoSoNhanNuoiId)}
                                      </span>
                                    </div>
                                    <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                                      Bé {pet.tenThuCung}
                                    </h3>
                                    <p className="text-xs text-slate-600">
                                      {pet.loaiThuCung || 'Thú cưng'} • {formatGioiTinh(pet.gioiTinhThuCung)} • {formatNhomTuoi(pet.nhomTuoiThuCung)}
                                      {pet.canNangThuCung ? ` • ${pet.canNangThuCung} kg` : ''}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {followUp.canReport && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenCreateReport(pet.hoSoNhanNuoiId, followUp.nextPeriod)}
                                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                                    >
                                      <Plus className="w-4 h-4" />
                                      <span>Gửi báo cáo Lần {followUp.nextPeriod?.lanBaoCao || followUp.submittedCount + 1}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReportFilterPet(pet.hoSoNhanNuoiId);
                                      navigate('/tai-khoan/bao-cao');
                                    }}
                                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                                  >
                                    Xem 3 kỳ báo cáo ({followUp.submittedCount}/3 đã nộp)
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div className="p-3.5 rounded-xl bg-white border border-slate-200/80">
                                  <span className="text-slate-400 block text-[11px]">Ngày bàn giao thực tế:</span>
                                  <strong className="text-emerald-800 text-sm">
                                    {formatDateTimeVN(pet.ngayBanGiaoThucTe)}
                                  </strong>
                                </div>
                                <div className="p-3.5 rounded-xl bg-white border border-slate-200/80">
                                  <span className="text-slate-400 block text-[11px]">Nhân viên phụ trách:</span>
                                  <strong className="text-slate-800 text-sm">
                                    {pet.tenNguoiBanGiao}
                                  </strong>
                                </div>
                                <div className="p-3.5 rounded-xl bg-white border border-slate-200/80">
                                  <span className="text-slate-400 block text-[11px]">Quy định báo cáo (90 ngày đầu):</span>
                                  <strong className="text-slate-800 text-sm">
                                    Đã nộp {followUp.submittedCount}/3 kỳ{' '}
                                    <span className="text-emerald-700 text-xs">
                                      (Hạn kỳ 3: {followUp.deadlineStr})
                                    </span>
                                  </strong>
                                </div>
                              </div>

                              {/* Hiển thị 3 kỳ báo cáo (+30, +60, +90 ngày) nhỏ hơn phía dưới có thể mở ra / đóng vào */}
                              {petReports.length > 0 && (
                                <details className="group rounded-xl border border-emerald-200/80 bg-white overflow-hidden text-xs">
                                  <summary className="cursor-pointer list-none px-3.5 py-2.5 bg-emerald-50/50 hover:bg-emerald-50 font-bold text-emerald-950 flex items-center justify-between gap-2 select-none">
                                    <span>3 lần báo cáo sau nhận nuôi của bé {pet.tenThuCung} (Đã nộp {followUp.submittedCount}/3)</span>
                                    <span className="text-emerald-700 transition-transform group-open:rotate-180">⌄</span>
                                  </summary>
                                  <div className="p-3 border-t border-emerald-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {petReports.slice(0, 3).map((period, idx) => {
                                      const lan = period.lanBaoCao || idx + 1;
                                      const st = resolveReportPeriodStatus(period);
                                      const isSub = st === 'DA_NOP';
                                      const isElig = st === 'DEN_HAN' || st === 'QUA_HAN';
                                      return (
                                        <div
                                          key={period.id}
                                          onClick={() => {
                                            if (st === 'CHUA_DEN_HAN') {
                                              showToast(
                                                'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
                                                'warning'
                                              );
                                            } else if (isElig) {
                                              handleOpenCreateReport(pet.hoSoNhanNuoiId, period);
                                            } else if (isSub) {
                                              navigate(`/tai-khoan/bao-cao/${period.id}`);
                                            }
                                          }}
                                          className={`p-3 rounded-xl bg-slate-50/70 border flex flex-col justify-between gap-2 transition ${isElig
                                            ? 'border-amber-300 hover:border-emerald-500 cursor-pointer'
                                            : isSub
                                              ? 'border-emerald-200 hover:border-emerald-400 cursor-pointer'
                                              : 'border-slate-200/80 cursor-not-allowed opacity-85'
                                            }`}
                                        >
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="font-extrabold text-slate-800">
                                              Lần {lan} (+{lan * 30} ngày)
                                            </span>
                                            <ReportPeriodStatusBadge status={st} />
                                          </div>
                                          <div className="text-[11px] text-slate-500 space-y-0.5">
                                            <p>Ngày hạn: <strong className="text-slate-700">{formatDateVN(period.hanBaoCao)}</strong></p>
                                            <p>Ngày gửi: <strong className="text-slate-700">{isSub ? formatDateTimeVN(period.ngayNop || period.ngayBaoCao) : 'Chưa gửi'}</strong></p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </details>
                              )}

                              {pet.ghiChuBanGiao && (
                                <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-700">
                                  <strong>Ghi chú:</strong> {pet.ghiChuBanGiao}
                                </div>
                              )}

                              {pet.duongDanAnhBanGiao && (
                                <div className="pt-1">
                                  <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                                    Hình ảnh bàn giao:
                                  </span>
                                  <img
                                    src={pet.duongDanAnhBanGiao}
                                    alt="Ảnh bàn giao"
                                    onClick={() =>
                                      setPreviewImage({
                                        url: pet.duongDanAnhBanGiao,
                                        title: `Ảnh bàn giao bé ${pet.tenThuCung}`
                                      })
                                    }
                                    className="h-36 w-auto rounded-xl object-cover border border-slate-200 cursor-pointer"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* =========================================================
                    5. TRANG BÁO CÁO SAU NHẬN NUÔI (POST-ADOPTION REPORTS - 3 KỲ / 90 NGÀY)
                ========================================================= */}
                {currentSection === 'reports' && (
                  <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 space-y-5">
                    {/* Header gọn rõ */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <h2 className="text-xl font-bold text-[#082b49]">
                          Báo cáo sau nhận nuôi
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">
                          Mỗi bé nhận nuôi cần gửi <strong className="text-slate-700">3 kỳ báo cáo</strong> (sau <strong className="text-slate-700">30, 60 và 90 ngày</strong> kể từ ngày đón bé) để trung tâm đồng hành chăm sóc sức khỏe cùng bạn.
                        </p>
                      </div>

                      {adoptedPetsList.some(p => {
                        const pReps = reports.filter(r => String(r.hoSoNhanNuoiId) === String(p.hoSoNhanNuoiId));
                        return getFollowUpStatus(p.ngayBanGiaoThucTe, pReps).canReport;
                      }) && (
                          <button
                            type="button"
                            onClick={() => handleOpenCreateReport(reportFilterPet !== 'ALL' ? reportFilterPet : '')}
                            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#2ba597] hover:bg-[#238d81] text-white text-sm font-semibold transition-colors self-start flex-shrink-0"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Gửi báo cáo ngay</span>
                          </button>
                        )}
                    </div>

                    {/* 4 thẻ tóm tắt tổng quan (bấm trực tiếp để lọc) */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      {[
                        {
                          id: 'ALL',
                          label: 'Thú cưng theo dõi',
                          value: adoptedPetsList.length,
                          hint: 'Xem đủ 3 kỳ / bé',
                          accent: 'text-[#082b49]',
                          activeRing: 'border-[#082b49] bg-[#f4f9fb]'
                        },
                        {
                          id: 'CAN_NOP',
                          label: 'Cần nộp ngay',
                          value: stats.dueReportsCount,
                          hint: stats.dueReportsCount > 0 ? 'Đến hạn / quá hạn' : 'Không có kỳ trễ',
                          accent: stats.dueReportsCount > 0 ? 'text-rose-600' : 'text-slate-800',
                          activeRing: 'border-rose-500 bg-rose-50/50'
                        },
                        {
                          id: 'CHUA_DEN_HAN',
                          label: 'Sắp đến hạn',
                          value: stats.upcomingReportsCount,
                          hint: 'Chưa mở nộp',
                          accent: 'text-sky-700',
                          activeRing: 'border-sky-500 bg-sky-50/50'
                        },
                        {
                          id: 'DA_NOP',
                          label: 'Đã hoàn thành',
                          value: stats.submittedReportsCount,
                          hint: 'Đã gửi trung tâm',
                          accent: 'text-emerald-700',
                          activeRing: 'border-emerald-500 bg-emerald-50/50'
                        }
                      ].map((card) => {
                        const isActive = reportTab === card.id;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => setReportTab(card.id)}
                            className={`text-left p-3.5 rounded-xl border transition-colors ${isActive
                              ? card.activeRing
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                              }`}
                          >
                            <div className="text-xs font-medium text-slate-500">{card.label}</div>
                            <div className={`text-2xl font-bold mt-0.5 leading-tight ${card.accent}`}>
                              {card.value}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">{card.hint}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Thanh chọn thú cưng & ghi chú màu trạng thái */}
                    {adoptedPetsList.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            Đã nộp
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                            Đến hạn / Quá hạn
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                            Chưa đến hạn
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {adoptedPetsList.length > 1 && (
                            <select
                              value={reportFilterPet}
                              onChange={(e) => setReportFilterPet(e.target.value)}
                              className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:border-[#2ba597] focus:ring-2 focus:ring-[#2ba597]/20"
                            >
                              <option value="ALL">Tất cả thú cưng ({adoptedPetsList.length} bé)</option>
                              {adoptedPetsList.map((p) => (
                                <option key={p.hoSoNhanNuoiId} value={p.hoSoNhanNuoiId}>
                                  Bé {p.tenThuCung}
                                </option>
                              ))}
                            </select>
                          )}
                          {(reportFilterPet !== 'ALL' || reportTab !== 'ALL') && (
                            <button
                              type="button"
                              onClick={handleResetReportFilters}
                              className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Xem tất cả</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Danh sách lộ trình 3 kỳ theo từng thú cưng (mở sẵn, trực quan) */}
                    {reportLoading ? (
                      <div className="py-16 text-center">
                        <Loader2 className="w-5 h-5 text-[#2ba597] animate-spin mx-auto mb-2" />
                        <p className="text-sm text-slate-500">Đang tải lộ trình báo cáo của các bé...</p>
                      </div>
                    ) : adoptedPetsList.length === 0 ? (
                      <div className="border border-dashed border-slate-300 rounded-xl py-12 px-4 text-center">
                        <h3 className="font-semibold text-slate-700">Chưa có thú cưng nào cần báo cáo</h3>
                        <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                          Sau khi bạn hoàn tất thủ tục nhận bé tại trung tâm, hệ thống sẽ tự động tạo sẵn lịch 3 kỳ báo cáo (ngày thứ 30, 60 và 90) tại đây.
                          Lịch báo cáo định kỳ (30, 60 và 90 ngày) sẽ hiển thị tại đây sau khi nhận bé tại trung tâm.
                        </p>
                      </div>
                    ) : (
                      (() => {
                        const getDaysDiffFromToday = (isoDate) => {
                          if (!isoDate) return null;
                          const target = new Date(isoDate);
                          if (Number.isNaN(target.getTime())) return null;
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          target.setHours(0, 0, 0, 0);
                          return Math.round((target - today) / (1000 * 60 * 60 * 24));
                        };

                        const filteredPetsByTab = adoptedPetsList
                          .filter(p => reportFilterPet === 'ALL' || String(p.hoSoNhanNuoiId) === String(reportFilterPet))
                          .map((pet) => {
                            const allPetPeriods = reports
                              .filter(r => String(r.hoSoNhanNuoiId) === String(pet.hoSoNhanNuoiId))
                              .sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));
                            const petDenHanCount = allPetPeriods.filter(r => {
                              if (r.daKhoa) return false;
                              return resolveReportPeriodStatus(r) === 'DEN_HAN';
                            }).length;
                            const petDueCount = allPetPeriods.filter(r => {
                              if (r.daKhoa) return false;
                              const st = resolveReportPeriodStatus(r);
                              return st === 'DEN_HAN' || st === 'QUA_HAN';
                            }).length;
                            const visiblePeriods = allPetPeriods.filter((r) => {
                              if (reportTab === 'ALL') return true;
                              const st = resolveReportPeriodStatus(r);
                              if (reportTab === 'CAN_NOP') return !r.daKhoa && (st === 'DEN_HAN' || st === 'QUA_HAN');
                              if (reportTab === 'CHUA_DEN_HAN') return !r.daKhoa && st === 'CHUA_DEN_HAN';
                              if (reportTab === 'DA_NOP') return st === 'DA_NOP';
                              return true;
                            });
                            return { pet, allPetPeriods, visiblePeriods, petDenHanCount, petDueCount };
                          })
                          .filter(({ visiblePeriods }) => reportTab === 'ALL' || visiblePeriods.length > 0)
                          // Ưu tiên đưa các bé có kỳ Đến hạn lên đầu danh sách, sau đó tới quá hạn
                          .sort((a, b) => {
                            const prioDiff = (b.petDenHanCount > 0 ? 1 : 0) - (a.petDenHanCount > 0 ? 1 : 0);
                            if (prioDiff !== 0) return prioDiff;
                            if (b.petDenHanCount !== a.petDenHanCount) return b.petDenHanCount - a.petDenHanCount;
                            return b.petDueCount - a.petDueCount;
                          });

                        if (filteredPetsByTab.length === 0) {
                          return (
                            <div className="border border-dashed border-slate-300 rounded-xl py-12 px-4 text-center space-y-2">
                              <h3 className="font-semibold text-slate-700">
                                {reportTab === 'CAN_NOP'
                                  ? 'Tuyệt vời! Bạn không có kỳ báo cáo nào bị trễ hay cần nộp hôm nay'
                                  : reportTab === 'CHUA_DEN_HAN'
                                    ? 'Không có kỳ báo cáo nào đang chờ đến hạn'
                                    : 'Bạn chưa gửi kỳ báo cáo nào'}
                              </h3>
                              <p className="text-sm text-slate-500 max-w-md mx-auto">
                                Bấm "Xem tất cả" để xem toàn bộ lộ trình 3 kỳ (30 - 60 - 90 ngày) của từng bé bạn đang chăm sóc.
                              </p>
                              <button
                                type="button"
                                onClick={handleResetReportFilters}
                                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
                              >
                                Xem tất cả thú cưng ({adoptedPetsList.length})
                              </button>
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-4">
                            {filteredPetsByTab.map(({ pet, allPetPeriods, visiblePeriods, petDenHanCount, petDueCount }) => {
                              const followUp = getFollowUpStatus(pet.ngayBanGiaoThucTe, allPetPeriods);
                              const progressPct = Math.min(100, Math.round((followUp.submittedCount / 3) * 100));
                              const isPriorityPet = petDenHanCount > 0;

                              return (
                                <div
                                  key={pet.hoSoNhanNuoiId}
                                  className={`rounded-xl border overflow-hidden bg-white ${isPriorityPet
                                    ? 'border-amber-300'
                                    : 'border-slate-200/80'
                                    }`}
                                >
                                  {/* Phần đầu thẻ: Thông tin bé & thanh tiến độ 3 kỳ */}
                                  <div className={`p-4 sm:px-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isPriorityPet
                                    ? 'bg-amber-50 border-amber-200'
                                    : 'bg-slate-50 border-slate-200/80'
                                    }`}>
                                    <div className="flex items-center gap-3.5">
                                      <img
                                        src={pet.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                                        alt={pet.tenThuCung}
                                        className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white flex-shrink-0"
                                      />
                                      <div className="space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <h3 className="text-base font-semibold text-[#082b49]">
                                            Bé {pet.tenThuCung}
                                          </h3>
                                          <span className="font-mono text-xs text-slate-500">
                                            {shortCode('HS', pet.hoSoNhanNuoiId)}
                                          </span>
                                          {followUp.isDeceased ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-200">
                                              Đã ghi nhận bé mất
                                            </span>
                                          ) : petDueCount > 0 ? (
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${isPriorityPet
                                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                                              : 'bg-rose-50 text-rose-800 border-rose-200'
                                              }`}>
                                              {isPriorityPet ? `${petDenHanCount} kỳ đến hạn` : `${petDueCount} kỳ cần nộp`}
                                            </span>
                                          ) : null}
                                          {!followUp.isDeceased && followUp.submittedCount >= 3 && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border bg-emerald-50 text-emerald-800 border-emerald-200">
                                              <CheckCircle2 className="w-3 h-3" />
                                              Hoàn tất 3 kỳ
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-xs text-slate-500">
                                          Ngày đón bé: <strong className="text-slate-700 font-semibold">{formatDateVN(pet.ngayBanGiaoThucTe)}</strong>
                                          {pet.loaiThuCung ? ` • ${pet.loaiThuCung}` : ''}
                                        </p>
                                      </div>
                                    </div>

                                    {/* Thanh tiến độ nộp báo cáo */}
                                    <div className="sm:w-48 flex-shrink-0 space-y-1.5">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="text-slate-500 font-medium">Tiến độ báo cáo</span>
                                        <span className="font-extrabold text-[#082b49]">{followUp.submittedCount} / 3 kỳ</span>
                                      </div>
                                      <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                                        <div
                                          className="h-full rounded-full bg-[#53c9bb] transition-all duration-300"
                                          style={{ width: `${progressPct}%` }}
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  {/* Lộ trình 3 kỳ hiển thị trực quan dạng 3 cột */}
                                  <div className="p-4 sm:p-5">
                                    {visiblePeriods.length === 0 ? (
                                      <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-500">
                                        Chưa có kỳ báo cáo nào được khởi tạo cho bé này.
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                                        {visiblePeriods.map((rep, idx) => {
                                          const lan = rep.lanBaoCao || idx + 1;
                                          const periodStatus = resolveReportPeriodStatus(rep);
                                          const isLocked = Boolean(rep.daKhoa);
                                          const isSubmitted = periodStatus === 'DA_NOP';
                                          const isOverdue = !isLocked && periodStatus === 'QUA_HAN';
                                          const isDueToday = !isLocked && periodStatus === 'DEN_HAN';
                                          const isEligible = !isLocked && (isDueToday || isOverdue);
                                          const evalItem = rep.danhGias?.[0];
                                          const isEvaluated = Boolean(evalItem);
                                          const daysDiff = getDaysDiffFromToday(rep.hanBaoCao);

                                          const cardStyle = isLocked
                                            ? 'border-slate-200 bg-slate-100/75 opacity-80'
                                            : isSubmitted
                                              ? 'border-emerald-200 bg-emerald-50/25'
                                              : isOverdue
                                                ? 'border-rose-300 bg-rose-50/35'
                                                : isDueToday
                                                  ? 'border-amber-400 border-2 bg-amber-50/75 shadow-xs font-semibold text-slate-900'
                                                  : 'border-slate-200 bg-slate-50/50';

                                          return (
                                            <div
                                              key={rep.id}
                                              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition ${cardStyle}`}
                                            >
                                              <div className="space-y-2.5">
                                                {/* Bước kỳ + trạng thái */}
                                                <div className="flex items-center justify-between gap-2">
                                                  <div className="flex items-center gap-2">
                                                    <span
                                                      className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center flex-shrink-0 ${isSubmitted
                                                        ? 'bg-emerald-600 text-white'
                                                        : isOverdue
                                                          ? 'bg-rose-600 text-white'
                                                          : isDueToday
                                                            ? 'bg-amber-500 text-white'
                                                            : 'bg-slate-200 text-slate-600'
                                                        }`}
                                                    >
                                                      {isSubmitted ? '✓' : lan}
                                                    </span>
                                                    <div>
                                                      <div className="text-xs font-extrabold text-slate-900">
                                                        Kỳ {lan} <span className="font-medium text-slate-400">({lan * 30} ngày)</span>
                                                      </div>
                                                    </div>
                                                  </div>
                                                  {isLocked ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-slate-200 text-slate-700 border-slate-300">
                                                      Đã khóa
                                                    </span>
                                                  ) : (
                                                    <ReportPeriodStatusBadge status={periodStatus} />
                                                  )}
                                                </div>

                                                {/* Ngày hạn & đếm ngược dễ hiểu */}
                                                <div className="text-xs space-y-1 bg-white/80 rounded-lg p-2.5 border border-slate-200/60">
                                                  <div className="flex items-center justify-between text-slate-600">
                                                    <span>Hạn nộp:</span>
                                                    <strong className={isOverdue ? 'text-rose-700' : 'text-slate-800'}>
                                                      {formatDateVN(rep.hanBaoCao) || '—'}
                                                    </strong>
                                                  </div>

                                                  {isSubmitted ? (
                                                    <>
                                                      <div className="flex items-center justify-between text-slate-600">
                                                        <span>Đã gửi:</span>
                                                        <strong className="text-emerald-700">
                                                          {formatDateVN(rep.ngayNop || rep.ngayBaoCao) || 'Đã nộp'}
                                                        </strong>
                                                      </div>
                                                      <div className="flex items-center justify-between text-slate-600">
                                                        <span>Sức khỏe:</span>
                                                        <strong className={getReportHealthTextColor(rep.tinhTrangSucKhoe)}>
                                                          {formatReportHealthLabel(rep.tinhTrangSucKhoe)}
                                                        </strong>
                                                      </div>
                                                      {rep.tinhTrangSucKhoe === 'QUA_DOI' ? (
                                                        rep.ngayThuCungMat && (
                                                          <div className="flex items-center justify-between text-slate-600">
                                                            <span>Ngày bé mất:</span>
                                                            <strong className="text-slate-800">{formatDateVN(rep.ngayThuCungMat)}</strong>
                                                          </div>
                                                        )
                                                      ) : (
                                                        rep.canNang != null && (
                                                          <div className="flex items-center justify-between text-slate-600">
                                                            <span>Cân nặng:</span>
                                                            <strong className="text-slate-800">{rep.canNang} kg</strong>
                                                          </div>
                                                        )
                                                      )}
                                                    </>
                                                  ) : isLocked ? (
                                                    <div className="text-[11px] text-slate-500 pt-0.5">
                                                      Kỳ báo cáo này đã được khóa sau khi quản lý xác nhận báo cáo trước.
                                                    </div>
                                                  ) : isOverdue ? (
                                                    <div className="text-[11px] font-semibold text-rose-600 pt-0.5">
                                                      {daysDiff != null && daysDiff < 0
                                                        ? `Đã trễ ${Math.abs(daysDiff)} ngày — hãy gửi bổ sung sớm nhé!`
                                                        : 'Đã quá hạn nộp — hãy gửi bổ sung sớm nhé!'}
                                                    </div>
                                                  ) : isDueToday ? (
                                                    <div className="text-[11px] font-semibold text-amber-700 pt-0.5">
                                                      Đến hạn hôm nay — gửi ảnh &amp; tình trạng bé ngay.
                                                    </div>
                                                  ) : (
                                                    <div className="text-[11px] text-slate-500 pt-0.5">
                                                      {daysDiff != null && daysDiff > 0
                                                        ? `Còn ${daysDiff} ngày nữa sẽ mở gửi báo cáo.`
                                                        : `Sẽ mở nộp vào ngày ${formatDateVN(rep.hanBaoCao)}.`}
                                                    </div>
                                                  )}
                                                </div>

                                                {/* Trạng thái xác nhận & Kết quả đánh giá (nếu đã nộp) */}
                                                {isSubmitted && (
                                                  <div className="text-[11px] space-y-1.5">
                                                    {Boolean(rep.daXacNhan || rep.ngayXacNhan) ? (
                                                      <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold inline-flex items-center gap-1.5 w-full">
                                                        <CheckCircle2 className="w-3 h-3 flex-shrink-0" />
                                                        <span>Quản lý đã xác nhận báo cáo</span>
                                                      </div>
                                                    ) : (
                                                      <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/70 text-amber-800 font-medium inline-flex items-center gap-1.5 w-full">
                                                        <Clock className="w-3 h-3 flex-shrink-0" />
                                                        <span>Đang chờ quản lý xác nhận</span>
                                                      </div>
                                                    )}

                                                    {isEvaluated && (
                                                      <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200/70 text-amber-900 space-y-0.5">
                                                        <div className="font-bold flex items-center gap-1">
                                                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                                          <span>Trung tâm đánh giá: {evalItem.soSao}/5 sao</span>
                                                        </div>
                                                        {evalItem.nhanXet && (
                                                          <p className="line-clamp-2 text-amber-800/90 italic">
                                                            "{evalItem.nhanXet}"
                                                          </p>
                                                        )}
                                                      </div>
                                                    )}
                                                  </div>
                                                )}
                                              </div>

                                              {/* Nút thao tác rõ ràng ở đáy mỗi thẻ kỳ */}
                                              <div className="pt-1">
                                                {isSubmitted ? (
                                                  <button
                                                    type="button"
                                                    onClick={() => navigate(`/tai-khoan/bao-cao/${rep.id}`)}
                                                    className="w-full py-2 px-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 hover:border-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                                                  >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>Xem chi tiết báo cáo</span>
                                                  </button>
                                                ) : isLocked ? (
                                                  <button
                                                    type="button"
                                                    disabled
                                                    className="w-full py-2 px-3 rounded-xl bg-slate-200 text-slate-500 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                                                  >
                                                    <span>Kỳ báo cáo đã bị khóa</span>
                                                  </button>
                                                ) : isEligible ? (
                                                  <button
                                                    type="button"
                                                    onClick={() => handleOpenCreateReport(rep.hoSoNhanNuoiId, rep)}
                                                    className={`w-full py-2 px-3 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition ${isOverdue
                                                      ? 'bg-rose-600 hover:bg-rose-700'
                                                      : 'bg-[#082b49] hover:bg-[#103c62]'
                                                      }`}
                                                  >
                                                    <Plus className="w-3.5 h-3.5" />
                                                    <span>{isOverdue ? `Gửi bù Kỳ ${lan} ngay` : `Gửi báo cáo Kỳ ${lan}`}</span>
                                                  </button>
                                                ) : (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      showToast(
                                                        `Kỳ ${lan} sẽ mở nộp vào ngày ${formatDateVN(rep.hanBaoCao)}.`,
                                                        'info'
                                                      )
                                                    }
                                                    className="w-full py-2 px-3 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                                                  >
                                                    <Clock className="w-3.5 h-3.5" />
                                                    <span>Chưa đến ngày nộp</span>
                                                  </button>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}

                {/* =========================================================
                    6. TRANG CHI TIẾT BÁO CÁO SAU NHẬN NUÔI (REPORT DETAIL)
                ========================================================= */}
                {currentSection === 'report-detail' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => navigate('/tai-khoan/bao-cao')}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Quay lại danh sách báo cáo</span>
                      </button>
                    </div>

                    {reportDetailLoading && !selectedReportDetail ? (
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                        <p className="text-sm font-medium">Đang tải chi tiết báo cáo...</p>
                      </div>
                    ) : !selectedReportDetail ? (
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
                        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
                        <p className="text-sm font-bold text-slate-800">Không tìm thấy báo cáo này</p>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6 text-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-extrabold">
                                Lần báo cáo {selectedReportDetail.lanBaoCao || 1} / 3
                              </span>
                              <ReportPeriodStatusBadge
                                status={resolveReportPeriodStatus(selectedReportDetail)}
                              />
                              {selectedReportDetail.danhGias?.length > 0 ? (
                                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                                  Đã được Quản lý đánh giá
                                </span>
                              ) : (
                                <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                                  Đang chờ trung tâm phản hồi
                                </span>
                              )}
                            </div>
                            <h2 className="text-xl font-extrabold text-slate-900 mt-2">
                              Chi tiết báo cáo tình trạng bé {selectedReportDetail.tenThuCung}
                            </h2>
                            <div className="flex flex-wrap items-center gap-4 text-slate-500 mt-1">
                              <span>
                                Hạn báo cáo: <strong className="text-slate-800">{formatDateTimeVN(selectedReportDetail.hanBaoCao) || '—'}</strong>
                              </span>
                              <span>
                                Ngày gửi thực tế: <strong className="text-slate-800">{formatDateTimeVN(selectedReportDetail.ngayNop || selectedReportDetail.ngayBaoCao) || 'Chưa gửi'}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Banner trạng thái xác nhận */}
                        {Boolean(selectedReportDetail.daXacNhan || selectedReportDetail.ngayXacNhan) ? (
                          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2 font-medium">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <span>
                              Báo cáo đã được quản lý xác nhận
                              {selectedReportDetail.tenNguoiXacNhan ? ` (${selectedReportDetail.tenNguoiXacNhan})` : ''}.
                            </span>
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2 font-medium">
                            <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                            <span>Báo cáo đang chờ quản lý đánh giá và xác nhận.</span>
                          </div>
                        )}

                        {/* Grid thông tin thú cưng & các chỉ số chăm sóc */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                                <Activity className="w-4 h-4 text-emerald-600" />
                                <span>Tình trạng chi tiết của thú cưng</span>
                              </h4>
                              <div className="space-y-2 text-slate-700">
                                <div className="flex justify-between py-1 border-b border-slate-200/60">
                                  <span className="text-slate-500">Thú cưng:</span>
                                  <strong>{selectedReportDetail.tenThuCung}</strong>
                                </div>
                                <div className="flex justify-between py-1 border-b border-slate-200/60">
                                  <span className="text-slate-500">Tình trạng sức khỏe:</span>
                                  <strong className={getReportHealthTextColor(selectedReportDetail.tinhTrangSucKhoe)}>
                                    {formatReportHealthLabel(selectedReportDetail.tinhTrangSucKhoe)}
                                  </strong>
                                </div>
                                {selectedReportDetail.tinhTrangSucKhoe === 'QUA_DOI' ? (
                                  <>
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                      <span className="text-slate-500">Ngày thú cưng mất:</span>
                                      <strong className="text-rose-700">
                                        {formatDateVN(selectedReportDetail.ngayThuCungMat) || 'Chưa cập nhật'}
                                      </strong>
                                    </div>
                                    <div className="py-1 space-y-1">
                                      <span className="text-slate-500 block">Nguyên nhân mất:</span>
                                      <p className="font-semibold text-slate-800 whitespace-pre-line">
                                        {selectedReportDetail.nguyenNhanMat || 'Chưa cập nhật'}
                                      </p>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                      <span className="text-slate-500">Cân nặng:</span>
                                      <strong>{selectedReportDetail.canNang ? `${selectedReportDetail.canNang} kg` : 'Chưa cập nhật'}</strong>
                                    </div>
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                      <span className="text-slate-500">Tình trạng ăn uống:</span>
                                      <strong>{selectedReportDetail.tinhTrangAnUong || 'Chưa cập nhật'}</strong>
                                    </div>
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                      <span className="text-slate-500">Tình trạng sinh hoạt:</span>
                                      <strong>{selectedReportDetail.tinhTrangSinhHoat || 'Chưa cập nhật'}</strong>
                                    </div>
                                    {selectedReportDetail.tinhTrangBenhLy && (
                                      <div className="flex justify-between py-1">
                                        <span className="text-slate-500">Triệu chứng / Bệnh lý:</span>
                                        <strong>{selectedReportDetail.tinhTrangBenhLy}</strong>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>

                            {(selectedReportDetail.noiDungChamSoc || selectedReportDetail.ghiChu) && (
                              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                                  {selectedReportDetail.tinhTrangSucKhoe === 'QUA_DOI' ? 'Ghi chú bổ sung' : 'Nội dung báo cáo chăm sóc'}
                                </h4>
                                {selectedReportDetail.noiDungChamSoc && (
                                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                                    {selectedReportDetail.noiDungChamSoc}
                                  </p>
                                )}
                                {selectedReportDetail.ghiChu && (
                                  <p className="text-slate-500 pt-2 border-t border-slate-100">
                                    <strong>Ghi chú thêm:</strong> {selectedReportDetail.ghiChu}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Hình ảnh minh chứng trong báo cáo (hỗ trợ nhiều ảnh) */}
                          <div className="space-y-3">
                            {(() => {
                              const reportImgs = getReportImages(selectedReportDetail);
                              return (
                                <>
                                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                                    <Camera className="w-4 h-4 text-emerald-600" />
                                    <span>Hình ảnh đính kèm trong báo cáo ({reportImgs.length})</span>
                                  </h4>
                                  {reportImgs.length > 0 ? (
                                    <div className="space-y-2.5">
                                      <div
                                        onClick={() =>
                                          setPreviewImage({
                                            url: reportImgs[0],
                                            title: `Ảnh 1/${reportImgs.length} — Báo cáo bé ${selectedReportDetail.tenThuCung}`
                                          })
                                        }
                                        className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer"
                                      >
                                        <img
                                          src={reportImgs[0]}
                                          alt={selectedReportDetail.tenThuCung}
                                          className="w-full h-64 object-cover hover:opacity-95 transition"
                                        />
                                      </div>
                                      {reportImgs.length > 1 && (
                                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                          {reportImgs.map((imgUrl, imgIdx) => (
                                            <button
                                              key={`${imgUrl}-${imgIdx}`}
                                              type="button"
                                              onClick={() =>
                                                setPreviewImage({
                                                  url: imgUrl,
                                                  title: `Ảnh ${imgIdx + 1}/${reportImgs.length} — Báo cáo bé ${selectedReportDetail.tenThuCung}`
                                                })
                                              }
                                              className="aspect-square rounded-xl overflow-hidden border border-slate-200 hover:border-emerald-400 transition bg-slate-100"
                                            >
                                              <img
                                                src={imgUrl}
                                                alt={`Ảnh báo cáo ${imgIdx + 1}`}
                                                className="w-full h-full object-cover"
                                              />
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="h-56 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                                      Không có ảnh đính kèm
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Phản hồi & đánh giá từ nhân viên trung tâm */}
                        <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                          <h4 className="font-bold text-emerald-950 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                            <MessageSquare className="w-4 h-4 text-emerald-600" />
                            <span>Phản hồi & Đánh giá từ Trung tâm Cứu trợ PetUp</span>
                          </h4>

                          {!selectedReportDetail.danhGias || selectedReportDetail.danhGias.length === 0 ? (
                            <p className="text-slate-600">
                              Báo cáo của bạn đã được hệ thống ghi nhận. Nhân viên phụ trách sẽ sớm xem xét và gửi đánh giá phản hồi tại đây.
                            </p>
                          ) : (
                            <div className="space-y-3">
                              {selectedReportDetail.danhGias.map((dg, idx) => (
                                <div
                                  key={dg.id || idx}
                                  className="p-4 rounded-xl bg-white border border-emerald-200 space-y-2"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900">
                                        {dg.tenNguoiNhanXet || 'Nhân viên Trung tâm PetUp'}
                                      </span>
                                      <div className="flex items-center gap-0.5 text-amber-500">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                          <Star
                                            key={s}
                                            className={`w-4 h-4 ${s <= (dg.soSao || 5) ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                                              }`}
                                          />
                                        ))}
                                        <span className="ml-1 font-bold text-amber-700">{dg.soSao || 5}/5 sao</span>
                                      </div>
                                    </div>
                                    <span className="text-[11px] text-slate-400">
                                      {formatDateTimeVN(dg.ngayDanhGia)}
                                    </span>
                                  </div>
                                  <p className="text-slate-700 leading-relaxed">
                                    {dg.nhanXet || 'Cảm ơn gia đình đã chăm sóc bé rất chu đáo và gửi báo cáo đầy đủ!'}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* =========================================================
                    6 & 10. TRANG ĐƠN HÀNG CỦA TÔI & LỊCH SỬ MUA HÀNG (ORDERS)
                ========================================================= */}
                {currentSection === 'orders' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <Package className="w-5 h-5 text-emerald-600" />
                        <span>Đơn hàng của tôi</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigate('/cua-hang')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition self-start sm:self-center"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Tiếp tục mua sắm</span>
                      </button>
                    </div>

                    {/* Chuyển đổi giữa Danh sách Đơn hàng & Lịch sử Sản phẩm đã mua */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
                      <button
                        type="button"
                        onClick={() => setOrderTab('ALL_ORDERS')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${orderTab === 'ALL_ORDERS'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Danh sách đơn hàng ({orders.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrderTab('PURCHASE_HISTORY')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${orderTab === 'PURCHASE_HISTORY'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Lịch sử sản phẩm đã mua ({purchasedItemsHistory.length})</span>
                      </button>
                    </div>

                    {orderTab === 'ALL_ORDERS' ? (
                      <>
                        {/* Bộ lọc trạng thái đơn hàng & Tìm kiếm mã đơn */}
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setOrderStatusFilter('ALL')}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${orderStatusFilter === 'ALL'
                                ? 'bg-slate-900 text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                              Tất cả ({orderPageData.totalElements || orders.length})
                            </button>
                            {orderStatusOptions.length > 0 ? (
                              orderStatusOptions.map(opt => (
                                <button
                                  key={opt.code}
                                  type="button"
                                  onClick={() => setOrderStatusFilter(opt.code)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${orderStatusFilter === opt.code
                                    ? 'bg-slate-900 text-white shadow-2xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                  {opt.label}
                                </button>
                              ))
                            ) : (
                              [
                                { id: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
                                { id: 'DANG_CHUAN_BI', label: 'Đang chuẩn bị' },
                                { id: 'CHO_GIAO', label: 'Chờ bàn giao' },
                                { id: 'DANG_GIAO', label: 'Đang giao' },
                                { id: 'DA_GIAO', label: 'Hoàn thành' },
                                { id: 'DA_HUY', label: 'Đã hủy' }
                              ].map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setOrderStatusFilter(tab.id)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${orderStatusFilter === tab.id
                                    ? 'bg-slate-900 text-white shadow-2xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                  {tab.label}
                                </button>
                              ))
                            )}

                            {(orderSearch || orderStatusFilter !== 'ALL') && (
                              <button
                                type="button"
                                onClick={handleResetOrderFilters}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition ml-auto"
                                title="Xóa bộ lọc"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Xóa bộ lọc</span>
                              </button>
                            )}
                          </div>

                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={orderSearch}
                              onChange={(e) => setOrderSearch(e.target.value)}
                              placeholder="Tìm kiếm theo mã đơn hàng, tên sản phẩm hoặc tên thú cưng..."
                              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                            />
                            {orderSearch && (
                              <button
                                type="button"
                                onClick={() => setOrderSearch('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {orderListLoading ? (
                          <div className="py-14 text-center space-y-2 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                            <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mx-auto" />
                            <p className="text-xs font-semibold text-slate-600">Đang tải danh sách đơn hàng...</p>
                          </div>
                        ) : orderPageData.totalElements === 0 && !orderSearch && orderStatusFilter === 'ALL' ? (
                          <div className="py-14 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                              <ShoppingBag className="w-7 h-7" />
                            </div>
                            <h3 className="text-base font-bold text-slate-800">
                              Bạn chưa có đơn hàng nào tại cửa hàng PetUp
                            </h3>
                            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                              Mỗi đơn hàng thức ăn, phụ kiện và đồ dùng thú cưng tại PetUp đều trực tiếp đóng góp vào quỹ cứu trợ các bé chó mèo cơ nhỡ.
                            </p>
                            <button
                              type="button"
                              onClick={() => navigate('/cua-hang')}
                              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
                            >
                              <ShoppingCart className="w-4 h-4" />
                              <span>Tiếp tục mua sắm</span>
                            </button>
                          </div>
                        ) : ordersList.length === 0 ? (
                          <div className="py-12 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                            <p className="text-sm font-bold text-slate-700">Không tìm thấy đơn hàng phù hợp</p>
                            <p className="text-xs text-slate-500">Vui lòng thử lại với mã đơn hàng hoặc bộ lọc trạng thái khác.</p>
                            <button
                              type="button"
                              onClick={handleResetOrderFilters}
                              className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 mx-auto transition"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Xóa bộ lọc</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {ordersList.map((order) => {
                              const items = order.chiTietDonHangs || [];
                              const firstItem = items[0] || null;
                              const totalQty = order.tongSoLuongSanPham || items.reduce((sum, i) => sum + Number(i.soLuong || 0), 0);
                              const canCancel = !order.canChonPhuongAnXuLy && (order.trangThai === 'CHO_XAC_NHAN' || order.trangThai === 'DANG_CHUAN_BI');
                              const isPickup = order.phuongThucNhan === 'NHAN_TAI_CUA_HANG';
                              const isBundleWithPet = order.loaiDonHang === 'MUA_KEM_NHAN_NUOI' && Boolean(order.hoSoNhanNuoiId);
                              const isPriority = order.trangThai === 'DANG_CHUAN_BI' || Boolean(order.canChonPhuongAnXuLy);

                              return (
                                <div
                                  key={order.id}
                                  className={`p-4 sm:p-5 rounded-2xl border transition space-y-4 ${isPriority
                                    ? 'bg-amber-50/55 border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400 shadow-xs font-semibold text-slate-900'
                                    : 'border-slate-200/90 hover:border-emerald-300 bg-white shadow-2xs'
                                    }`}
                                >
                                  {/* Dòng tiêu đề đơn hàng */}
                                  <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${isPriority ? 'border-amber-200/80' : 'border-slate-100'}`}>
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                      <span
                                        className={`px-2.5 py-1 rounded-lg font-mono ${isPriority ? 'bg-slate-950 text-white font-extrabold' : 'bg-slate-900 text-white font-bold'}`}
                                        title={`Mã đơn đầy đủ: ${order.id}`}
                                      >
                                        {shortCode('DH', order.id)}
                                      </span>
                                      <span className={`flex items-center gap-1 ${isPriority ? 'font-bold text-slate-900' : 'text-slate-500'}`}>
                                        <Calendar className={`w-3.5 h-3.5 ${isPriority ? 'text-amber-600' : 'text-slate-400'}`} />
                                        Ngày đặt: <strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-slate-700'}>{formatDateTimeVN(order.ngayDat)}</strong>
                                      </span>
                                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${isPickup
                                        ? 'bg-teal-50 text-teal-800 border-teal-200'
                                        : 'bg-blue-50 text-blue-800 border-blue-200'
                                        }`}>
                                        {isPickup ? (
                                          <>
                                            <Building2 className="w-3 h-3" />
                                            <span>
                                              {isBundleWithPet
                                                ? `Nhận tại trung tâm cùng thú cưng${order.tenThuCungNhanNuoi ? ` (${order.tenThuCungNhanNuoi})` : ''}`
                                                : 'Đơn lẻ · Nhận tại cửa hàng'}
                                            </span>
                                          </>
                                        ) : (
                                          <>
                                            <Truck className="w-3 h-3" />
                                            <span>Đơn lẻ · Giao hàng tận nơi</span>
                                          </>
                                        )}
                                      </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <PaymentStatusBadge status={order.trangThaiThanhToan} />
                                      <OrderStatusBadge status={order.trangThai} phuongThucNhan={order.phuongThucNhan} />
                                    </div>
                                  </div>

                                  {order.canChonPhuongAnXuLy && (
                                    <div className="p-3.5 rounded-xl bg-amber-100/70 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                      <div className="flex items-start gap-2">
                                        <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                                        <div>
                                          <p className="font-extrabold text-amber-950">
                                            Đơn nhận nuôi đi kèm đã bị hủy — Vui lòng chọn phương án xử lý
                                          </p>
                                          <p className="text-[11px] text-amber-900 mt-0.5">
                                            Bạn có thể chọn hủy đơn, tiếp tục nhận tại cửa hàng hoặc giao hàng tận nơi (chuyển thành đơn lẻ).
                                          </p>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenBundleActionModal(order)}
                                        className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs transition flex-shrink-0 self-start sm:self-center"
                                      >
                                        Chọn phương án xử lý
                                      </button>
                                    </div>
                                  )}

                                  {/* Sản phẩm đại diện & tổng quan */}
                                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-start gap-3.5">
                                      <img
                                        src={firstItem?.duongDanAnh || FALLBACK_PRODUCT_IMAGE}
                                        alt={firstItem?.tenSanPham || 'Sản phẩm PetUp'}
                                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                                      />
                                      <div className="space-y-1 text-xs">
                                        <h3 className={`text-sm font-extrabold ${isPriority ? 'text-slate-950' : 'text-slate-900'}`}>
                                          {firstItem?.tenSanPham || 'Đơn hàng sản phẩm PetUp'}
                                        </h3>
                                        <p className={isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}>
                                          SL: <strong>{firstItem?.soLuong || 1}</strong> ×{' '}
                                          <strong>{Number(firstItem?.donGia || 0).toLocaleString('vi-VN')} ₫</strong>
                                          {items.length > 1 && (
                                            <span className={`ml-2 px-2 py-0.5 rounded-full font-semibold ${isPriority ? 'bg-amber-100 text-slate-900' : 'bg-slate-100 text-slate-700'}`}>
                                              +{items.length - 1} sản phẩm khác
                                            </span>
                                          )}
                                        </p>
                                        <p className={isPriority ? 'font-semibold text-slate-800' : 'text-slate-500'}>
                                          Tổng: <strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-slate-800'}>{totalQty} sản phẩm</strong>
                                          {' • '}<strong className={isPriority ? 'text-slate-950 font-extrabold' : 'text-slate-700'}>{PAYMENT_METHOD_LABELS[order.phuongThucThanhToan] || order.phuongThucThanhToan}</strong>
                                        </p>
                                        {order.trangThai === 'DA_HUY' && order.lyDoHuy && (
                                          <p className="text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg mt-1 inline-block">
                                            <strong>Lý do hủy:</strong> {order.lyDoHuy}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                                      <div className="text-left md:text-right">
                                        <span className="text-[11px] text-slate-500 block">Tổng tiền đơn hàng</span>
                                        <strong className="text-base font-extrabold text-emerald-700">
                                          {Number(order.tongTien || 0).toLocaleString('vi-VN')} ₫
                                        </strong>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-2">
                                        {canCancel && (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenCancelOrder(order)}
                                            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1 transition"
                                          >
                                            <Ban className="w-3.5 h-3.5" />
                                            <span>Hủy đơn</span>
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => navigate(`/tai-khoan/don-hang/${order.id}`)}
                                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 shadow-2xs transition"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                          <span>Xem chi tiết</span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            <AccountPagination
                              currentPage={orderCurrentPage}
                              totalPages={orderPageData.totalPages || 0}
                              totalElements={orderPageData.totalElements || 0}
                              onPageChange={setOrderCurrentPage}
                              label="đơn hàng"
                            />
                          </div>
                        )}
                      </>
                    ) : (
                      /* TAB 10: LỊCH SỬ SẢN PHẨM ĐÃ MUA & MUA LẠI NHANH */
                      <div className="space-y-4">
                        {purchasedItemsHistory.length === 0 ? (
                          <div className="py-12 text-center space-y-3 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                            <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto" />
                            <p className="text-xs text-slate-500">Bạn chưa có sản phẩm nào trong lịch sử mua hàng.</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {purchasedItemsHistory.map((hist) => {
                              const isAvailable =
                                hist.trangThaiSanPhamHienTai === 'DANG_BAN' &&
                                Number(hist.soLuongTonHienTai ?? 0) > 0;
                              return (
                                <div
                                  key={hist.sanPhamId}
                                  className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3.5 shadow-2xs"
                                >
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={hist.duongDanAnh || FALLBACK_PRODUCT_IMAGE}
                                      alt={hist.tenSanPham}
                                      onClick={() => navigate(`/san-pham/${hist.sanPhamId}`)}
                                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 cursor-pointer flex-shrink-0"
                                    />
                                    <div className="space-y-1 text-xs">
                                      <h4
                                        onClick={() => navigate(`/san-pham/${hist.sanPhamId}`)}
                                        className="font-extrabold text-slate-900 hover:text-emerald-700 cursor-pointer line-clamp-1"
                                      >
                                        {hist.tenSanPham}
                                      </h4>
                                      <p className="text-slate-500">
                                        Đã mua: <strong>{hist.tongSoLuongDaMua}</strong> ({hist.soLanMua} lần) • Đơn giá gần nhất:{' '}
                                        <strong className="text-emerald-700">
                                          {Number(hist.donGiaMuaGanNhat || 0).toLocaleString('vi-VN')} ₫
                                        </strong>
                                      </p>
                                      <div className="flex items-center gap-2">
                                        {isAvailable ? (
                                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                            Còn hàng ({hist.soLuongTonHienTai})
                                          </span>
                                        ) : (
                                          <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                            {hist.trangThaiSanPhamHienTai !== 'DANG_BAN' ? 'Ngừng kinh doanh' : 'Tạm hết hàng'}
                                          </span>
                                        )}
                                        <span className="text-[11px] text-slate-400">
                                          Gần nhất: {formatDateVN(hist.ngayMuaGanNhat)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* =========================================================
                    7 & 8. TRANG CHI TIẾT ĐƠN HÀNG & THEO DÕI TIẾN TRÌNH (ORDER DETAIL)
                ========================================================= */}
                {currentSection === 'order-detail' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('/tai-khoan/don-hang')}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Quay lại danh sách đơn hàng</span>
                      </button>

                      {selectedOrderDetail &&
                        (selectedOrderDetail.trangThai === 'CHO_XAC_NHAN' || selectedOrderDetail.trangThai === 'DANG_CHUAN_BI') && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenCancelOrder(selectedOrderDetail)}
                              className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Hủy đơn hàng</span>
                            </button>
                          </div>
                        )}
                    </div>

                    {orderDetailLoading && !selectedOrderDetail ? (
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                        <p className="text-sm font-medium">Đang tải thông tin chi tiết đơn hàng...</p>
                      </div>
                    ) : orderDetailError && !selectedOrderDetail ? (
                      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
                        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
                        <h3 className="text-base font-bold text-slate-900">Không thể truy cập đơn hàng</h3>
                        <p className="text-xs text-slate-600">{orderDetailError}</p>
                        <button
                          type="button"
                          onClick={() => navigate('/tai-khoan/don-hang')}
                          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                        >
                          Về danh sách đơn hàng của tôi
                        </button>
                      </div>
                    ) : selectedOrderDetail ? (
                      (() => {
                        const ord = selectedOrderDetail;
                        const isPickupOrder = ord.phuongThucNhan === 'NHAN_TAI_CUA_HANG';
                        const isBundleWithPet = ord.loaiDonHang === 'MUA_KEM_NHAN_NUOI' && Boolean(ord.hoSoNhanNuoiId);
                        const statusOrder = isPickupOrder
                          ? ['CHO_XAC_NHAN', 'DANG_CHUAN_BI', 'CHO_GIAO', 'DA_GIAO']
                          : ['CHO_XAC_NHAN', 'DANG_CHUAN_BI', 'DANG_GIAO', 'DA_GIAO'];
                        const currentStepIdx = statusOrder.indexOf(ord.trangThai);
                        const timelineSteps = [
                          {
                            key: 'CHO_XAC_NHAN',
                            title: 'Đặt hàng thành công',
                            desc: `Đã ghi nhận lúc ${formatDateTimeVN(ord.ngayDat)}`
                          },
                          {
                            key: 'DANG_CHUAN_BI',
                            title: 'Đang chuẩn bị hàng',
                            desc: 'Nhân viên kho PetUp đang đóng gói sản phẩm'
                          },
                          {
                            key: isPickupOrder ? 'CHO_GIAO' : 'DANG_GIAO',
                            title: isPickupOrder ? 'Chờ bàn giao' : 'Đang giao hàng',
                            desc: isBundleWithPet
                              ? 'Sản phẩm đã đóng gói sẵn tại cửa hàng, chờ bàn giao cùng thú cưng'
                              : isPickupOrder
                                ? 'Sản phẩm đã đóng gói sẵn tại cửa hàng, mời bạn đến nhận'
                                : 'Đơn vị vận chuyển đang giao đến địa chỉ của bạn'
                          },
                          {
                            key: 'DA_GIAO',
                            title: isBundleWithPet
                              ? 'Đã nhận hàng cùng thú cưng'
                              : isPickupOrder
                                ? 'Đã nhận hàng tại cửa hàng'
                                : 'Đã giao hàng thành công',
                            desc: 'Đơn hàng đã hoàn tất bàn giao cho khách hàng'
                          }
                        ];

                        return (
                          <div className="space-y-6">
                            {ord.canChonPhuongAnXuLy && (
                              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-xs shadow-xs">
                                <div className="flex items-start gap-2.5">
                                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                  <div className="space-y-1">
                                    <h3 className="font-extrabold text-sm text-amber-950">
                                      Đơn nhận nuôi liên kết đã bị hủy — Vui lòng chọn phương án xử lý đơn hàng
                                    </h3>
                                    <p className="text-amber-900 leading-relaxed">
                                      Bạn có thể chọn <strong>Hủy đơn hàng</strong>, <strong>Tiếp tục nhận tại cửa hàng</strong> hoặc <strong>Giao hàng tận nơi</strong>. Khi chọn tiếp tục, đơn hàng sẽ được chuyển sang loại <strong>Đơn lẻ</strong>.
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleOpenBundleActionModal(ord)}
                                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs transition flex-shrink-0 self-start sm:self-center"
                                >
                                  Chọn phương án xử lý
                                </button>
                              </div>
                            )}

                            {/* PHẦN A: THÔNG TIN ĐƠN HÀNG */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold">
                                      {shortCode('DH', ord.id)}
                                    </span>
                                    <h2 className="text-lg font-extrabold text-slate-900">
                                      Chi tiết đơn hàng
                                    </h2>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-1">
                                    Ngày đặt: <strong className="text-slate-700">{formatDateTimeVN(ord.ngayDat)}</strong>
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <PaymentStatusBadge status={ord.trangThaiThanhToan} />
                                  <OrderStatusBadge status={ord.trangThai} phuongThucNhan={ord.phuongThucNhan} />
                                </div>
                              </div>

                              {/* PHẦN 8: TIMELINE THEO DÕI TIẾN TRÌNH ĐƠN HÀNG */}
                              <div className="pt-2">
                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Tiến trình xử lý đơn hàng</span>
                                </h3>

                                {ord.trangThai === 'DA_HUY' ? (
                                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs">
                                    <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                      <h4 className="font-extrabold text-rose-900 text-sm">Đơn hàng đã bị hủy</h4>
                                      <p className="text-rose-800">
                                        {ord.lyDoHuy
                                          ? `Lý do hủy: ${ord.lyDoHuy}`
                                          : 'Đơn hàng đã được hủy theo yêu cầu và số lượng sản phẩm đã được hoàn trả về kho.'}
                                      </p>
                                      {ord.trangThaiThanhToan === 'DA_HOAN_TIEN' && (
                                        <p className="text-purple-800 font-semibold">
                                          Trạng thái thanh toán: Đã ghi nhận hoàn tiền cho khách hàng.
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                    {timelineSteps.map((step, idx) => {
                                      const isDone = currentStepIdx >= idx;
                                      const isCurrent = currentStepIdx === idx;
                                      return (
                                        <div
                                          key={step.key}
                                          className={`p-3.5 rounded-2xl border text-xs transition ${isCurrent
                                            ? 'bg-emerald-50/90 border-emerald-400 shadow-2xs'
                                            : isDone
                                              ? 'bg-slate-50 border-emerald-200'
                                              : 'bg-white border-slate-200 opacity-60'
                                            }`}
                                        >
                                          <div className="flex items-center gap-2 mb-1.5">
                                            <span
                                              className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center ${isDone
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-slate-200 text-slate-600'
                                                }`}
                                            >
                                              {isDone ? '✓' : idx + 1}
                                            </span>
                                            <strong className={isDone ? 'text-slate-900' : 'text-slate-500'}>
                                              {step.title}
                                            </strong>
                                          </div>
                                          <p className="text-[11px] text-slate-500 leading-relaxed">{step.desc}</p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              {ord.anhMinhChungGiaoHang && (
                                <div className="pt-3 border-t border-slate-100">
                                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                                    {isBundleWithPet
                                      ? 'Ảnh minh chứng bàn giao sản phẩm cùng thú cưng'
                                      : isPickupOrder
                                        ? 'Ảnh minh chứng nhận hàng tại cửa hàng'
                                        : 'Ảnh minh chứng giao hàng'}
                                  </h4>
                                  <a
                                    href={ord.anhMinhChungGiaoHang}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-block"
                                  >
                                    <img
                                      src={ord.anhMinhChungGiaoHang}
                                      alt="Ảnh minh chứng giao hàng"
                                      className="h-44 w-auto rounded-2xl object-cover border border-emerald-200 hover:opacity-95 transition"
                                    />
                                  </a>
                                </div>
                              )}
                            </div>

                            {/* PHẦN D & C: THÔNG TIN NHẬN HÀNG & THÔNG TIN THANH TOÁN */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* D. Thông tin nhận hàng */}
                              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3 text-xs">
                                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                                  {isPickupOrder ? (
                                    <>
                                      <Building2 className="w-4 h-4 text-teal-600" />
                                      <span>
                                        {isBundleWithPet
                                          ? 'Thông tin nhận hàng tại Trung tâm cùng thú cưng'
                                          : 'Thông tin nhận hàng tại cửa hàng'}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Truck className="w-4 h-4 text-emerald-600" />
                                      <span>Thông tin giao hàng tận nơi</span>
                                    </>
                                  )}
                                </h3>

                                {isPickupOrder ? (
                                  <div className="space-y-3">
                                    <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 space-y-1.5">
                                      <div className="flex justify-between">
                                        <span className="text-slate-500">Hình thức nhận:</span>
                                        <strong className="text-teal-900">
                                          {isBundleWithPet
                                            ? 'Nhận trực tiếp tại trung tâm cùng thú cưng'
                                            : 'Nhận trực tiếp tại cửa hàng'}
                                        </strong>
                                      </div>
                                      <div className="flex justify-between gap-3">
                                        <span className="text-slate-500 flex-shrink-0">Địa điểm nhận:</span>
                                        <strong className="text-slate-800 text-right">{ord.diaChiGiaoHang || CENTER_LOCATION}</strong>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-slate-500">Người nhận:</span>
                                        <strong className="text-slate-800">{ord.tenNguoiDat || currentUser?.hoTen} ({ord.sdtNguoiDat || currentUser?.soDienThoai || '—'})</strong>
                                      </div>
                                    </div>

                                    {ord.hoSoNhanNuoiId && (
                                      <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                          <img
                                            src={ord.hinhAnhThuCungNhanNuoi || FALLBACK_PET_IMAGE}
                                            alt={ord.tenThuCungNhanNuoi || 'Thú cưng'}
                                            className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                                          />
                                          <div className="space-y-0.5">
                                            <span className="font-mono text-[11px] font-bold text-emerald-700">
                                              Đơn nhận nuôi: {shortCode('HS', ord.hoSoNhanNuoiId)}
                                            </span>
                                            <h4 className="font-extrabold text-slate-900 text-sm">
                                              Bé {ord.tenThuCungNhanNuoi || 'Thú cưng PetUp'}
                                            </h4>
                                            {ord.ngayHenNhanNuoi ? (
                                              <p className="text-indigo-700 font-semibold text-[11px]">
                                                Lịch hẹn nhận bé: {formatDateTimeVN(ord.ngayHenNhanNuoi)}
                                              </p>
                                            ) : (
                                              <p className="text-slate-500 text-[11px]">
                                                Nhận sản phẩm khi đến trung tâm đón thú cưng
                                              </p>
                                            )}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${ord.hoSoNhanNuoiId}`)}
                                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-300 text-emerald-700 font-bold text-[11px]"
                                        >
                                          Xem hồ sơ
                                        </button>
                                      </div>
                                    )}

                                    {ord.ghiChu && (
                                      <div className="pt-2 border-t border-slate-100">
                                        <span className="text-slate-500 block mb-0.5">Ghi chú đơn hàng:</span>
                                        <p className="text-slate-800 font-medium">{ord.ghiChu}</p>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-2.5">
                                    <div className="flex justify-between">
                                      <span className="text-slate-500">Hình thức nhận hàng:</span>
                                      <strong className="text-slate-900">Giao hàng tận nơi</strong>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-slate-500">Người nhận:</span>
                                      <strong className="text-slate-900">{ord.tenNguoiDat || currentUser?.hoTen || '—'}</strong>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-slate-500">Số điện thoại:</span>
                                      <strong className="text-slate-900">{ord.sdtNguoiDat || currentUser?.soDienThoai || '—'}</strong>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                      <span className="text-slate-500 flex-shrink-0">Địa chỉ giao hàng:</span>
                                      <strong className="text-slate-900 text-right">{ord.diaChiGiaoHang || '—'}</strong>
                                    </div>
                                    {ord.ghiChu && (
                                      <div className="pt-2 border-t border-slate-100">
                                        <span className="text-slate-500 block mb-0.5">Ghi chú giao hàng:</span>
                                        <p className="text-slate-800 font-medium">{ord.ghiChu}</p>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* C. Thông tin thanh toán */}
                              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3 text-xs">
                                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                                  <CreditCard className="w-4 h-4 text-emerald-600" />
                                  <span>Thông tin thanh toán</span>
                                </h3>

                                <div className="space-y-2">
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Phương thức thanh toán:</span>
                                    <strong className="text-slate-900">
                                      {PAYMENT_METHOD_LABELS[ord.phuongThucThanhToan] || ord.phuongThucThanhToan}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span className="text-slate-500">Trạng thái thanh toán:</span>
                                    <PaymentStatusBadge status={ord.trangThaiThanhToan} />
                                  </div>
                                  <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                                    <div className="flex justify-between">
                                      <span className="text-slate-500">Tạm tính ({ord.tongSoLuongSanPham || (ord.chiTietDonHangs || []).length} sản phẩm):</span>
                                      <strong className="text-slate-800">
                                        {Number(ord.tamTinh || ord.tongTien || 0).toLocaleString('vi-VN')} ₫
                                      </strong>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-slate-500">
                                        Giảm giá khuyến mãi {ord.maKhuyenMai ? `(${ord.maKhuyenMai})` : ''}:
                                      </span>
                                      <strong className="text-emerald-700">
                                        -{Number(ord.soTienGiam || 0).toLocaleString('vi-VN')} ₫
                                      </strong>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-slate-500">Phí vận chuyển:</span>
                                      <strong className="text-slate-800">
                                        {Number(ord.phiVanChuyen || 0) === 0
                                          ? 'Miễn phí (0 ₫)'
                                          : `${Number(ord.phiVanChuyen).toLocaleString('vi-VN')} ₫`}
                                      </strong>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                                      <strong className="text-slate-900">Tổng thanh toán:</strong>
                                      <strong className="text-emerald-700 text-base font-extrabold">
                                        {Number(ord.tongTien || 0).toLocaleString('vi-VN')} ₫
                                      </strong>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* KHỐI THANH TOÁN NGÂN HÀNG VIETQR (NẾU CHỌN CHUYỂN KHOẢN) */}
                            {['CHUYEN_KHOAN', 'VN_PAY'].includes(ord.phuongThucThanhToan) && (
                              <BankPaymentPanel
                                order={ord}
                                onOrderUpdated={(updated) => {
                                  setSelectedOrderDetail(updated);
                                  fetchPortalData();
                                }}
                                showToast={showToast}
                              />
                            )}

                            {/* PHẦN B: DANH SÁCH SẢN PHẨM TRONG ĐƠN HÀNG */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                                  <ShoppingBag className="w-4 h-4 text-emerald-600" />
                                  <span>Sản phẩm trong đơn ({(ord.chiTietDonHangs || []).length})</span>
                                </h3>
                              </div>

                              <div className="divide-y divide-slate-100 text-xs">
                                {(ord.chiTietDonHangs || []).map((item) => (
                                  <div
                                    key={item.id || item.sanPhamId}
                                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-3.5">
                                      <img
                                        src={item.duongDanAnh || FALLBACK_PRODUCT_IMAGE}
                                        alt={item.tenSanPham}
                                        onClick={() => item.sanPhamId && navigate(`/san-pham/${item.sanPhamId}`)}
                                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 cursor-pointer flex-shrink-0"
                                      />
                                      <div className="space-y-1">
                                        <h4
                                          onClick={() => item.sanPhamId && navigate(`/san-pham/${item.sanPhamId}`)}
                                          className="text-sm font-extrabold text-slate-900 hover:text-emerald-700 cursor-pointer"
                                        >
                                          {item.tenSanPham}
                                        </h4>
                                        <div className="flex flex-wrap items-center gap-3 text-slate-500">
                                          <span>
                                            Đơn giá:{' '}
                                            <strong className="text-slate-800">
                                              {Number(item.donGia || 0).toLocaleString('vi-VN')} ₫
                                            </strong>
                                          </span>
                                          <span>•</span>
                                          <span>
                                            SL: <strong className="text-slate-800">x{item.soLuong}</strong>
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                                      <div className="text-right">
                                        <span className="text-[11px] text-slate-400 block">Thành tiền</span>
                                        <strong className="text-sm font-extrabold text-emerald-700">
                                          {Number(item.thanhTien || Number(item.donGia || 0) * Number(item.soLuong || 1)).toLocaleString('vi-VN')} ₫
                                        </strong>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })()
                    ) : null}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================
          MODAL CHI TIẾT LỊCH HẸN GẶP THÚ CƯNG
      ========================================================= */}
      {selectedAppointmentModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedAppointmentModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-indigo-600" />
                <span>Chi tiết Lịch hẹn Nhận nuôi</span>
              </h3>
              <HandoverStatusBadge status={selectedAppointmentModal.trangThai} />
            </div>

            <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <img
                src={selectedAppointmentModal.hinhAnhThuCung || FALLBACK_PET_IMAGE}
                alt={selectedAppointmentModal.tenThuCung}
                className="w-16 h-16 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <span className="font-mono text-[11px] font-bold text-slate-500">
                  Mã đơn: {shortCode('HS', selectedAppointmentModal.hoSoNhanNuoiId)}
                </span>
                <h4 className="text-sm font-extrabold text-slate-900">
                  Bé {selectedAppointmentModal.tenThuCung}
                </h4>
                <p className="text-slate-500">
                  {selectedAppointmentModal.loaiThuCung || 'Thú cưng'} • {formatGioiTinh(selectedAppointmentModal.gioiTinhThuCung)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 p-4 rounded-xl border border-indigo-100 bg-indigo-50/40">
              <div className="flex justify-between">
                <span className="text-slate-500">Ngày hẹn gặp:</span>
                <strong className="text-indigo-950">{formatDateVN(selectedAppointmentModal.ngayHen)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Giờ hẹn dự kiến:</span>
                <strong className="text-indigo-950">{formatTimeVN(selectedAppointmentModal.ngayHen)}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 flex-shrink-0">Địa điểm:</span>
                <strong className="text-slate-800 text-right">{CENTER_LOCATION}</strong>
              </div>
              {selectedAppointmentModal.tenNguoiBanGiao && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Nhân viên phụ trách:</span>
                  <strong className="text-slate-800">{selectedAppointmentModal.tenNguoiBanGiao}</strong>
                </div>
              )}
              {(selectedAppointmentModal.ghiChuHen || selectedAppointmentModal.ghiChu) && (
                <div className="pt-2 border-t border-indigo-100">
                  <span className="text-slate-500 block mb-1">Ghi chú từ nhân viên trung tâm:</span>
                  <p className="text-slate-800 font-medium">
                    {selectedAppointmentModal.ghiChuHen || selectedAppointmentModal.ghiChu}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedAppointmentModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedAppointmentModal.hoSoNhanNuoiId;
                  setSelectedAppointmentModal(null);
                  navigate(`/tai-khoan/don-nhan-nuoi/${id}`);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                Xem đơn đăng ký
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL FORM GỬI BÁO CÁO SAU NHẬN NUÔI (HEADER CỐ ĐỊNH - BODY CUỘN ĐỘC LẬP - FOOTER CỐ ĐỊNH)
      ========================================================= */}
      {isCreateReportOpen && (() => {
        const selectedPet = adoptedPetsList.find(
          p => String(p.hoSoNhanNuoiId) === String(reportForm.hoSoNhanNuoiId)
        ) || adoptedPetsList[0] || null;
        const currentPetPeriods = reports
          .filter(r => String(r.hoSoNhanNuoiId) === String(reportForm.hoSoNhanNuoiId))
          .sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));
        const activePeriod = currentPetPeriods.find(
          p =>
            (reportForm.baoCaoId && String(p.id) === String(reportForm.baoCaoId)) ||
            Number(p.lanBaoCao) === Number(reportForm.lanBaoCao)
        ) || null;
        const activeStatus = activePeriod ? resolveReportPeriodStatus(activePeriod) : 'DEN_HAN';

        return (
          <div
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={() => setIsCreateReportOpen(false)}
          >
            <div
              className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER CỐ ĐỊNH */}
              <div className="flex-shrink-0 px-5 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2 truncate">
                    <FileHeart className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>Gửi báo cáo tình trạng thú cưng</span>
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {selectedPet && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold text-[11px]">
                        Thú cưng: Bé {selectedPet.tenThuCung}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                      Lần báo cáo {reportForm.lanBaoCao || 1} / 3 (+{(reportForm.lanBaoCao || 1) * 30} ngày)
                    </span>
                    {activePeriod && <ReportPeriodStatusBadge status={activeStatus} />}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCreateReportOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition flex-shrink-0"
                  title="Đóng"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* BODY CUỘN ĐỘC LẬP */}
              <form
                id="post-adoption-report-form"
                onSubmit={handlePreSubmitReport}
                className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
              >
                {/* Thông tin kỳ báo cáo & Hạn báo cáo */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">
                      Thông tin kỳ báo cáo & Hạn gửi báo cáo:
                    </span>
                    {activePeriod && (
                      <span className="text-slate-600">
                        Hạn báo cáo: <strong className="text-slate-900">{formatDateVN(activePeriod.hanBaoCao)}</strong> (00:00 – 23:59:59)
                      </span>
                    )}
                  </div>

                  {currentPetPeriods.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {currentPetPeriods.slice(0, 3).map((p, idx) => {
                        const lan = p.lanBaoCao || idx + 1;
                        const st = resolveReportPeriodStatus(p);
                        const isSub = st === 'DA_NOP';
                        const isElig = st === 'DEN_HAN' || st === 'QUA_HAN';
                        const isSelected = Number(reportForm.lanBaoCao) === Number(lan);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              if (st === 'CHUA_DEN_HAN') {
                                showToast(
                                  'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
                                  'warning'
                                );
                                return;
                              }
                              if (isSub) {
                                showToast(
                                  `Báo cáo Lần ${lan} đã được nộp trước đó, không thể gửi lại.`,
                                  'warning'
                                );
                                return;
                              }
                              setReportForm(prev => ({
                                ...prev,
                                baoCaoId: p.id,
                                lanBaoCao: lan
                              }));
                            }}
                            className={`p-2.5 rounded-xl border text-left text-[11px] space-y-1 transition ${isSelected
                              ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                              : isElig
                                ? 'bg-white border-amber-300 hover:border-emerald-400 cursor-pointer'
                                : 'bg-slate-100 border-slate-200 opacity-70 cursor-not-allowed'
                              }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <strong className="text-slate-900">Lần {lan} (+{lan * 30} ngày)</strong>
                              <ReportPeriodStatusBadge status={st} />
                            </div>
                            <p className="text-slate-600">
                              Hạn: <strong>{formatDateVN(p.hanBaoCao)}</strong>
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeStatus === 'QUA_HAN' && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <span>
                        Cảnh báo quá hạn: Kỳ báo cáo Lần {reportForm.lanBaoCao || 1} đã quá ngày hạn ({formatDateVN(activePeriod?.hanBaoCao)}). Vui lòng hoàn thành và gửi báo cáo bổ sung.
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Thú cưng đã nhận nuôi <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={reportForm.hoSoNhanNuoiId}
                      onChange={(e) => {
                        const newHoSoId = e.target.value;
                        const petPeriods = reports
                          .filter(r => String(r.hoSoNhanNuoiId) === String(newHoSoId))
                          .sort((a, b) => (a.lanBaoCao || 99) - (b.lanBaoCao || 99));
                        const nextEligible = petPeriods.find(isPeriodEligibleToSubmit);
                        if (!nextEligible) {
                          showToast(
                            'Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.',
                            'warning'
                          );
                          return;
                        }
                        setReportForm({
                          ...reportForm,
                          hoSoNhanNuoiId: newHoSoId,
                          baoCaoId: nextEligible.id || '',
                          lanBaoCao: nextEligible.lanBaoCao || 1
                        });
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      {adoptedPetsList
                        .filter(p => {
                          const pReps = reports.filter(r => String(r.hoSoNhanNuoiId) === String(p.hoSoNhanNuoiId));
                          return getFollowUpStatus(p.ngayBanGiaoThucTe, pReps).canReport;
                        })
                        .map((pet) => (
                          <option key={pet.hoSoNhanNuoiId} value={pet.hoSoNhanNuoiId}>
                            Bé {pet.tenThuCung} (Bàn giao: {formatDateVN(pet.ngayBanGiaoThucTe)})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tình trạng sức khỏe <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: 'KHOE_MANH', label: 'Khỏe mạnh', activeCls: 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/15' },
                        { value: 'ON_DINH', label: 'Ổn định', activeCls: 'bg-sky-50 border-sky-500 text-sky-800 ring-2 ring-sky-500/15' },
                        { value: 'CAN_THEO_DOI', label: 'Cần theo dõi', activeCls: 'bg-amber-50 border-amber-500 text-amber-800 ring-2 ring-amber-500/15' },
                        { value: 'QUA_DOI', label: 'Qua đời', activeCls: 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/15' }
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setReportForm((prev) => ({
                              ...prev,
                              tinhTrangSucKhoe: opt.value,
                              ...(opt.value !== 'QUA_DOI' ? { ngayThuCungMat: '', nguyenNhanMat: '' } : {})
                            }))
                          }
                          className={`px-3 py-2 rounded-xl border text-xs font-bold transition ${
                            reportForm.tinhTrangSucKhoe === opt.value
                              ? opt.activeCls
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {reportForm.tinhTrangSucKhoe === 'QUA_DOI' ? (
                  <div className="space-y-3.5 p-3.5 rounded-xl bg-rose-50/50 border border-rose-200/80">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Ngày thú cưng mất <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="date"
                          required
                          min={toDateInputValue(selectedPet?.ngayBanGiaoThucTe) || undefined}
                          max={getTodayVNDateInputValue()}
                          value={reportForm.ngayThuCungMat}
                          onChange={(e) => setReportForm({ ...reportForm, ngayThuCungMat: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Ghi chú thêm (nếu có)
                        </label>
                        <input
                          type="text"
                          value={reportForm.ghiChu}
                          onChange={(e) => setReportForm({ ...reportForm, ghiChu: e.target.value })}
                          placeholder="Nhập ghi chú thêm nếu cần"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Nguyên nhân thú cưng mất <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows="3"
                        required
                        value={reportForm.nguyenNhanMat}
                        onChange={(e) => setReportForm({ ...reportForm, nguyenNhanMat: e.target.value })}
                        placeholder="Nhập nguyên nhân thú cưng mất"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Cân nặng hiện tại (kg)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="100"
                          value={reportForm.canNang}
                          onChange={(e) => setReportForm({ ...reportForm, canNang: e.target.value })}
                          placeholder="Nhập cân nặng hiện tại (kg)"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Tình trạng ăn uống
                        </label>
                        <input
                          type="text"
                          value={reportForm.tinhTrangAnUong}
                          onChange={(e) => setReportForm({ ...reportForm, tinhTrangAnUong: e.target.value })}
                          placeholder="Nhập tình trạng ăn uống"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Tình trạng sinh hoạt &amp; thích nghi
                        </label>
                        <input
                          type="text"
                          value={reportForm.tinhTrangSinhHoat}
                          onChange={(e) => setReportForm({ ...reportForm, tinhTrangSinhHoat: e.target.value })}
                          placeholder="Nhập tình trạng sinh hoạt và thích nghi"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Tình trạng bệnh lý (nếu có)
                        </label>
                        <input
                          type="text"
                          value={reportForm.tinhTrangBenhLy}
                          onChange={(e) => setReportForm({ ...reportForm, tinhTrangBenhLy: e.target.value })}
                          placeholder="Nhập tình trạng bệnh lý (nếu có)"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Nội dung báo cáo tình trạng hiện tại của thú cưng <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows="3"
                        required
                        value={reportForm.noiDungChamSoc}
                        onChange={(e) => setReportForm({ ...reportForm, noiDungChamSoc: e.target.value })}
                        placeholder="Nhập nội dung chăm sóc và tình trạng hiện tại của thú cưng"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </>
                )}

                {/* Tải nhiều ảnh minh chứng */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">
                      {reportForm.tinhTrangSucKhoe === 'QUA_DOI'
                        ? 'Hình ảnh đính kèm (tùy chọn)'
                        : 'Hình ảnh minh chứng thực tế của thú cưng'}
                      {reportForm.tinhTrangSucKhoe !== 'QUA_DOI' && <span className="text-rose-500"> *</span>}
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {(reportForm.hinhAnhs || []).length} / 8 ảnh
                    </span>
                  </div>

                  {(reportForm.hinhAnhs || []).length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mb-2.5">
                      {reportForm.hinhAnhs.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className="relative aspect-square rounded-xl overflow-hidden border border-emerald-200 bg-slate-100 group"
                        >
                          <img
                            src={imgUrl}
                            alt={`Ảnh báo cáo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveReportImage(idx)}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white hover:bg-rose-700 shadow"
                            title="Xóa ảnh này"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {(reportForm.hinhAnhs || []).length < 8 && (
                    <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl cursor-pointer bg-slate-50/60 transition">
                      {uploadingReportImg ? (
                        <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Đang tải ảnh lên hệ thống...</span>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-5 h-5 text-emerald-600 mb-1" />
                          <span className="font-bold text-slate-700">
                            {(reportForm.hinhAnhs || []).length > 0
                              ? 'Nhấn để thêm ảnh khác'
                              : 'Nhấn để chọn một hoặc nhiều ảnh'}
                          </span>
                          <span className="text-[11px] text-slate-400 mt-0.5">
                            Hỗ trợ chọn nhiều ảnh cùng lúc (JPG, PNG, WEBP — tối đa 8 ảnh)
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleReportImageUpload}
                        disabled={uploadingReportImg}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </form>

              {/* FOOTER CỐ ĐỊNH LUÔN HIỂN THỊ */}
              <div className="flex-shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateReportOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  form="post-adoption-report-form"
                  disabled={uploadingReportImg || submittingReport}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs transition disabled:opacity-50"
                >
                  {submittingReport ? 'Đang gửi...' : 'Gửi báo cáo'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* =========================================================
          MODAL XÁC NHẬN TRƯỚC KHI GỬI BÁO CÁO SAU NHẬN NUÔI
      ========================================================= */}
      {isConfirmSubmitReportOpen && (
        <div
          className="fixed inset-0 z-[110] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsConfirmSubmitReportOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-emerald-800 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Xác nhận gửi báo cáo định kỳ</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {reportForm.tinhTrangSucKhoe === 'QUA_DOI'
                ? 'Bạn có chắc chắn muốn gửi báo cáo xác nhận thú cưng đã qua đời tới Trung tâm Cứu trợ PetUp không? Sau khi gửi, quản lý trung tâm sẽ xem xét và xác nhận báo cáo trước khi khóa các kỳ báo cáo tiếp theo.'
                : 'Bạn có chắc chắn muốn gửi báo cáo tình trạng thú cưng này tới Trung tâm Cứu trợ PetUp không? Sau khi gửi, quản lý trung tâm sẽ xem xét và xác nhận trên hệ thống.'}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmSubmitReportOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                disabled={submittingReport}
                onClick={handleConfirmSubmitReport}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50"
              >
                {submittingReport ? 'Đang gửi...' : 'Xác nhận gửi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL XÁC NHẬN HỦY ĐƠN ĐĂNG KÝ NHẬN NUÔI (KHI CHƯA DUYỆT)
      ========================================================= */}
      {cancelAdoptionModal && (
        <div
          className="fixed inset-0 !m-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !cancellingAdoption && setCancelAdoptionModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <Ban className="w-5 h-5" />
                <span>Xác nhận hủy đơn nhận nuôi {cancelAdoptionModal.code}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmCancelAdoption} className="space-y-4">
              <p className="text-slate-600 leading-relaxed">
                Bạn muốn hủy đơn đăng ký nhận nuôi bé <strong>{cancelAdoptionModal.tenThuCung}</strong> ({cancelAdoptionModal.code})?
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Lý do hủy đơn <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'Thay đổi kế hoạch cá nhân',
                    'Chưa sẵn sàng điều kiện chăm sóc',
                    'Muốn đăng ký nhận nuôi bé khác',
                    'Gửi nhầm thông tin hồ sơ'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelAdoptionReason(preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition ${cancelAdoptionReason === preset
                        ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows="3"
                  required
                  value={cancelAdoptionReason}
                  onChange={(e) => setCancelAdoptionReason(e.target.value)}
                  placeholder="Nhập lý do hủy đơn đăng ký nhận nuôi"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={cancellingAdoption}
                  onClick={() => setCancelAdoptionModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={cancellingAdoption}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {cancellingAdoption && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{cancellingAdoption ? 'Đang xử lý...' : 'Xác nhận hủy đơn'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          9. MODAL XÁC NHẬN HỦY ĐƠN HÀNG & NHẬP LÝ DO HỦY
      ========================================================= */}
      {cancelOrderModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !cancellingOrder && setCancelOrderModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <Ban className="w-5 h-5" />
                <span>Xác nhận Hủy Đơn Hàng {cancelOrderModal.code}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmCancelOrder} className="space-y-4">
              <p className="text-slate-600 leading-relaxed">
                Bạn muốn hủy đơn hàng <strong>{cancelOrderModal.code}</strong> ({Number(cancelOrderModal.tongTien || 0).toLocaleString('vi-VN')} ₫)?
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Lý do hủy đơn hàng <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'Muốn thay đổi sản phẩm / số lượng',
                    'Muốn thay đổi địa chỉ hoặc hình thức nhận hàng',
                    'Đặt nhầm đơn hàng',
                    'Chưa có nhu cầu mua lúc này'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelReason(preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition ${cancelReason === preset
                        ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows="3"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do hủy đơn hàng của bạn..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={cancellingOrder}
                  onClick={() => setCancelOrderModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={cancellingOrder}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {cancellingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{cancellingOrder ? 'Đang xử lý...' : 'Xác nhận hủy đơn'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL CHỌN PHƯƠNG ÁN XỬ LÝ ĐƠN MUA KÈM SAU KHI HỦY ĐƠN NHẬN NUÔI
      ========================================================= */}
      {bundleActionModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !submittingBundleAction && setBundleActionModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-amber-700" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Xử lý đơn hàng {shortCode('DH', bundleActionModal.id)}
                </h3>
              </div>
              <button
                type="button"
                disabled={submittingBundleAction}
                onClick={() => setBundleActionModal(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleSubmitBundleAction} className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-slate-700">
                  Đơn nhận nuôi đi kèm đã bị hủy. Vui lòng chọn cách xử lý đơn hàng trị giá{' '}
                  <strong className="text-emerald-700">
                    {Number(bundleActionModal.tongTien || 0).toLocaleString('vi-VN')} ₫
                  </strong>
                  :
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    value: 'NHAN_TAI_CUA_HANG',
                    title: 'Tiếp tục — Nhận tại cửa hàng',
                    desc: 'Chuyển thành Đơn lẻ và nhận trực tiếp tại cửa hàng PetUp Đà Nẵng.',
                    icon: Building2,
                    activeClass: 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500'
                  },
                  {
                    value: 'GIAO_HANG_TAN_NOI',
                    title: 'Tiếp tục — Giao hàng tận nơi',
                    desc: 'Chuyển thành Đơn lẻ và giao sản phẩm đến địa chỉ của bạn.',
                    icon: Truck,
                    activeClass: 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500'
                  },
                  {
                    value: 'HUY_DON',
                    title: 'Hủy đơn hàng',
                    desc: bundleActionModal.trangThaiThanhToan === 'DA_THANH_TOAN'
                      ? 'Hủy đơn, hoàn trả tồn kho và chuyển trạng thái sang Đã hoàn tiền.'
                      : 'Hủy đơn hàng và hoàn trả số lượng sản phẩm về kho.',
                    icon: Ban,
                    activeClass: 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-500'
                  }
                ].map((opt) => {
                  const Icon = opt.icon;
                  const checked = bundleActionForm.hanhDong === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${checked ? opt.activeClass : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                    >
                      <input
                        type="radio"
                        name="bundleAction"
                        value={opt.value}
                        checked={checked}
                        onChange={(e) => setBundleActionForm((prev) => ({ ...prev, hanhDong: e.target.value }))}
                        className="mt-0.5 accent-emerald-600"
                      />
                      <div className="flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <Icon className="w-4 h-4 text-slate-600" />
                          <span>{opt.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{opt.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {bundleActionForm.hanhDong === 'GIAO_HANG_TAN_NOI' && (
                <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-3">
                  <p className="font-bold text-blue-950 text-xs">
                    Thông tin người nhận & giao hàng tận nơi
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Họ tên người nhận <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={bundleActionForm.tenNguoiNhan}
                        onChange={(e) => setBundleActionForm((prev) => ({ ...prev, tenNguoiNhan: e.target.value }))}
                        placeholder="Nhập họ tên người nhận"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Số điện thoại <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={bundleActionForm.soDienThoai}
                        onChange={(e) => setBundleActionForm((prev) => ({ ...prev, soDienThoai: e.target.value }))}
                        placeholder="Nhập số điện thoại liên hệ"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Địa chỉ giao hàng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={bundleActionForm.diaChiGiaoHang}
                      onChange={(e) => setBundleActionForm((prev) => ({ ...prev, diaChiGiaoHang: e.target.value }))}
                      placeholder="Nhập địa chỉ giao hàng chi tiết"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                    />
                  </div>
                </div>
              )}

              {bundleActionForm.hanhDong === 'HUY_DON' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Lý do hủy đơn (tùy chọn)
                    Lý do hủy đơn
                  </label>
                  <textarea
                    rows="2"
                    value={bundleActionForm.lyDoHuy}
                    onChange={(e) => setBundleActionForm((prev) => ({ ...prev, lyDoHuy: e.target.value }))}
                    placeholder="Nhập lý do hủy đơn hàng"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 text-xs"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingBundleAction}
                  onClick={() => setBundleActionModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submittingBundleAction}
                  className={`px-5 py-2 rounded-xl text-white font-bold shadow-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition ${bundleActionForm.hanhDong === 'HUY_DON'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                >
                  {submittingBundleAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {submittingBundleAction
                      ? 'Đang xử lý...'
                      : bundleActionForm.hanhDong === 'HUY_DON'
                        ? 'Xác nhận hủy đơn'
                        : 'Xác nhận chuyển đơn lẻ'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL PHÓNG TO HÌNH ẢNH MINH CHỨNG / BÀN GIAO / BÁO CÁO
      ========================================================= */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-bold text-slate-800 truncate">{previewImage.title}</p>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Đóng
              </button>
            </div>
            <div className="rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center max-h-[70vh]">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
