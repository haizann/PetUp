import React from 'react';
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertTriangle,
  CheckCircle2,
  X,
  Inbox,
  Loader2,
  RotateCcw
} from 'lucide-react';

// ==========================================
// FORMATTERS
// ==========================================
export function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 ₫';
  return Number(amount).toLocaleString('vi-VN') + ' ₫';
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  try {
    const raw = String(dateStr).trim();
    // Nếu chỉ có ngày (YYYY-MM-DD) thì không tự parse UTC để tránh lệch thành 07:00
    const dateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
      return `${dateOnlyMatch[3]}/${dateOnlyMatch[2]}/${dateOnlyMatch[1]}`;
    }
    const d = new Date(raw);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

// ==========================================
// PAGE HEADER (Zenith / Shadcn minimal style)
// ==========================================
export function PageHeader({ title, description, icon: Icon, action, actionLabel, onAction, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-zinc-200/80">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="w-9 h-9 rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200/80 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div>
          <h1 className="text-xl font-semibold text-zinc-950 tracking-tight">{title}</h1>
          {description && <p className="text-sm text-zinc-500 mt-0.5">{description}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2.5 flex-wrap">
        {children}
        {action || (actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>{actionLabel}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// STAT CARD (Zenith / Shadcn metric card)
// ==========================================
export function StatCard({ title, value, subtext, icon: Icon, trend, trendUp }) {
  return (
    <div className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-zinc-300 transition-colors flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-zinc-500 truncate">{title}</p>
        {Icon && (
          <Icon className="w-4 h-4 text-zinc-400 flex-shrink-0" />
        )}
      </div>

      <div>
        <p className="text-2xl font-semibold text-zinc-950 tracking-tight tabular-nums leading-none">
          {value}
        </p>
        {(subtext || trend) && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-zinc-500">
            {trend && (
              <span
                className={`inline-flex items-center font-medium px-1.5 py-0.5 rounded text-[11px] ${
                  trendUp
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {trendUp ? '+' : ''}{trend}
              </span>
            )}
            {subtext && <span className="truncate">{subtext}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// STATUS BADGE (Refined shadcn pill with subtle status dot)
// ==========================================
const BADGE_MAP = {
  // Thú cưng
  CHO_KHAM: { label: 'Chờ khám', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  CHO_KHAM_LAI: { label: 'Chờ khám lại', dot: 'bg-orange-500', bg: 'bg-orange-50/70', text: 'text-orange-800', border: 'border-orange-200/80' },
  DANG_DIEU_TRI: { label: 'Đang điều trị', dot: 'bg-violet-500', bg: 'bg-violet-50/70', text: 'text-violet-800', border: 'border-violet-200/80' },
  DANG_CHO_DANG_BAI: { label: 'Chờ đăng bài', dot: 'bg-sky-500', bg: 'bg-sky-50/70', text: 'text-sky-800', border: 'border-sky-200/80' },
  DANG_CHAM_SOC: { label: 'Đang chăm sóc', dot: 'bg-blue-500', bg: 'bg-blue-50/70', text: 'text-blue-800', border: 'border-blue-200/80' },
  DANG_CHO_NHAN_NUOI: { label: 'Chờ nhận nuôi', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  DA_DUOC_NHAN_NUOI: { label: 'Đã nhận nuôi', dot: 'bg-teal-500', bg: 'bg-teal-50/70', text: 'text-teal-800', border: 'border-teal-200/80' },
  TAM_NGUNG_NHAN_NUOI: { label: 'Tạm ngừng', dot: 'bg-zinc-400', bg: 'bg-zinc-100', text: 'text-zinc-700', border: 'border-zinc-200' },
  DA_MAT: { label: 'Đã mất', dot: 'bg-zinc-400', bg: 'bg-zinc-100', text: 'text-zinc-600', border: 'border-zinc-200' },
  SAN_SANG_NHAN_NUOI: { label: 'Chờ nhận nuôi', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  DA_NHAN_NUOI: { label: 'Đã nhận nuôi', dot: 'bg-teal-500', bg: 'bg-teal-50/70', text: 'text-teal-800', border: 'border-teal-200/80' },
  MOI_TIEP_NHAN: { label: 'Chờ khám', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  NGUNG_NHAN_NUOI: { label: 'Tạm ngừng', dot: 'bg-zinc-400', bg: 'bg-zinc-100', text: 'text-zinc-700', border: 'border-zinc-200' },

  // Bài đăng & Nhận nuôi
  DANG_HIEN_THI: { label: 'Hiển thị', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  DA_AN: { label: 'Đã ẩn', dot: 'bg-zinc-400', bg: 'bg-zinc-100', text: 'text-zinc-600', border: 'border-zinc-200' },
  CHO_DUYET: { label: 'Chờ duyệt', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  DA_DUYET: { label: 'Đã duyệt', dot: 'bg-blue-500', bg: 'bg-blue-50/70', text: 'text-blue-800', border: 'border-blue-200/80' },
  TU_CHOI: { label: 'Từ chối', dot: 'bg-rose-500', bg: 'bg-rose-50/70', text: 'text-rose-800', border: 'border-rose-200/80' },

  // Bàn giao
  CHO_BAN_GIAO: { label: 'Chờ bàn giao', dot: 'bg-indigo-500', bg: 'bg-indigo-50/70', text: 'text-indigo-800', border: 'border-indigo-200/80' },
  DA_BAN_GIAO: { label: 'Đã bàn giao', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },

  // Báo cáo sau nhận nuôi
  CHUA_DEN_HAN: { label: 'Chưa đến hạn', dot: 'bg-zinc-400', bg: 'bg-zinc-100', text: 'text-zinc-700', border: 'border-zinc-200' },
  DEN_HAN: { label: 'Đến hạn', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  DA_NOP: { label: 'Đã nộp', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  QUA_HAN: { label: 'Quá hạn', dot: 'bg-rose-500', bg: 'bg-rose-50/70', text: 'text-rose-800', border: 'border-rose-200/80' },

  // Đơn hàng & Sản phẩm
  CHO_XAC_NHAN: { label: 'Chờ xác nhận', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  DANG_CHUAN_BI: { label: 'Đang chuẩn bị', dot: 'bg-blue-500', bg: 'bg-blue-50/70', text: 'text-blue-800', border: 'border-blue-200/80' },
  DANG_XU_LY: { label: 'Đang chuẩn bị', dot: 'bg-blue-500', bg: 'bg-blue-50/70', text: 'text-blue-800', border: 'border-blue-200/80' },
  CHO_GIAO: { label: 'Chờ bàn giao', dot: 'bg-teal-500', bg: 'bg-teal-50/70', text: 'text-teal-800', border: 'border-teal-200/80' },
  DANG_GIAO: { label: 'Đang giao', dot: 'bg-violet-500', bg: 'bg-violet-50/70', text: 'text-violet-800', border: 'border-violet-200/80' },
  DA_GIAO: { label: 'Đã giao', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  HOAN_THANH: { label: 'Hoàn thành', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  DA_HUY: { label: 'Đã hủy', dot: 'bg-rose-500', bg: 'bg-rose-50/70', text: 'text-rose-800', border: 'border-rose-200/80' },
  DANG_BAN: { label: 'Đang bán', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  HET_HANG: { label: 'Hết hàng', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  NGUNG_BAN: { label: 'Ngừng bán', dot: 'bg-zinc-400', bg: 'bg-zinc-100', text: 'text-zinc-600', border: 'border-zinc-200' },

  // Thanh toán
  DA_THANH_TOAN: { label: 'Đã thanh toán', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  CHUA_THANH_TOAN: { label: 'Chưa thanh toán', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  DA_HOAN_TIEN: { label: 'Đã hoàn tiền', dot: 'bg-violet-500', bg: 'bg-violet-50/70', text: 'text-violet-800', border: 'border-violet-200/80' },
  HOAN_TIEN: { label: 'Đã hoàn tiền', dot: 'bg-violet-500', bg: 'bg-violet-50/70', text: 'text-violet-800', border: 'border-violet-200/80' },
  THAT_BAI: { label: 'Thất bại', dot: 'bg-rose-500', bg: 'bg-rose-50/70', text: 'text-rose-800', border: 'border-rose-200/80' },

  // Hình thức nhận hàng
  GIAO_TAN_NHA: { label: 'Giao tận nơi', dot: 'bg-indigo-500', bg: 'bg-indigo-50/70', text: 'text-indigo-800', border: 'border-indigo-200/80' },
  GIAO_HANG_TAN_NOI: { label: 'Giao tận nơi', dot: 'bg-indigo-500', bg: 'bg-indigo-50/70', text: 'text-indigo-800', border: 'border-indigo-200/80' },
  NHAN_TAI_TRUNG_TAM: { label: 'Nhận tại trạm', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },
  NHAN_TAI_CUA_HANG: { label: 'Nhận tại trạm', dot: 'bg-amber-500', bg: 'bg-amber-50/70', text: 'text-amber-800', border: 'border-amber-200/80' },

  // Chung
  HOAT_DONG: { label: 'Hoạt động', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
  KHOA: { label: 'Đã khóa', dot: 'bg-rose-500', bg: 'bg-rose-50/70', text: 'text-rose-800', border: 'border-rose-200/80' },
  DA_XAC_NHAN: { label: 'Đã xác nhận', dot: 'bg-emerald-500', bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200/80' },
};

export function StatusBadge({ status, label }) {
  const conf = BADGE_MAP[status] || {
    label: label || status || '—',
    dot: 'bg-zinc-400',
    bg: 'bg-zinc-100',
    text: 'text-zinc-700',
    border: 'border-zinc-200'
  };

  const displayText = label || conf.label || status;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${conf.bg} ${conf.text} ${conf.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${conf.dot}`} />
      {displayText}
    </span>
  );
}

// ==========================================
// MODAL (Crisp shadcn dialog)
// ==========================================
export function Modal({ isOpen, onClose, title, children, size = 'md', footer }) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size] || 'max-w-lg';

  return (
    <div className="fixed inset-0 !m-0 z-50 overflow-y-auto bg-zinc-950/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        className={`bg-white rounded-xl shadow-xl border border-zinc-200 w-full ${sizeClasses} overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-150`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200/80">
          <h3 className="text-base font-semibold text-zinc-950 tracking-tight">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-zinc-200/80 bg-zinc-50/60">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// CONFIRM MODAL
// ==========================================
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Xác nhận hành động',
  message,
  confirmText = 'Xác nhận',
  confirmVariant = 'danger',
  isDanger,
  loading = false
}) {
  if (!isOpen) return null;

  const dangerMode = typeof isDanger === 'boolean' ? isDanger : confirmVariant === 'danger';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-3.5 mb-5">
        <div
          className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${
            dangerMode
              ? 'bg-rose-50 text-rose-600 border-rose-200/70'
              : 'bg-emerald-50 text-emerald-600 border-emerald-200/70'
          }`}
        >
          {dangerMode ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
        </div>
        <p className="text-sm text-zinc-600 leading-relaxed">{message}</p>
      </div>
      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="h-9 px-3.5 rounded-lg text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 transition"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`h-9 px-3.5 rounded-lg text-xs font-medium text-white transition disabled:opacity-50 ${
            dangerMode ? 'bg-rose-600 hover:bg-rose-700' : 'bg-zinc-900 hover:bg-zinc-800'
          }`}
        >
          {loading ? 'Đang xử lý...' : confirmText}
        </button>
      </div>
    </Modal>
  );
}

// ==========================================
// SEARCH & FILTER BAR (Zenith toolbar)
// ==========================================
export function SearchFilterBar({ searchValue, onSearchChange, searchPlaceholder = 'Tìm kiếm...', filters, onReset, children }) {
  return (
    <div className="bg-white p-3.5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] mb-5 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full h-9 pl-9 pr-8 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 bg-white placeholder:text-zinc-400 transition"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters}
        {children}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-zinc-600 hover:text-zinc-950 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-lg transition"
            title="Xóa tất cả điều kiện lọc và đặt lại ban đầu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại</span>
          </button>
        )}
      </div>
    </div>
  );
}

// ==========================================
// PAGINATION (Zenith table footer)
// ==========================================
export function Pagination({ currentPage, totalPages, onPageChange, totalItems }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white border-t border-zinc-200/80 text-sm text-zinc-600 rounded-b-xl">
      <div className="text-xs text-zinc-500 tabular-nums">
        Trang <span className="font-medium text-zinc-900">{currentPage}</span> / <span className="font-medium text-zinc-900">{totalPages}</span>
        {totalItems !== undefined && (
          <span> · Tổng <strong className="font-medium text-zinc-900">{totalItems}</strong> mục</span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-600 transition"
          title="Trang đầu"
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-600 transition"
          title="Trang trước"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <span className="h-8 min-w-[32px] px-2.5 inline-flex items-center justify-center text-xs font-semibold text-white bg-zinc-900 rounded-md tabular-nums">
          {currentPage}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-600 transition"
          title="Trang kế tiếp"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-600 transition"
          title="Trang cuối"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ==========================================
// EMPTY STATE
// ==========================================
export function EmptyState({ icon: Icon = Inbox, title = 'Chưa có dữ liệu', description, actionLabel, onAction }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200/90 p-12 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-xl bg-zinc-100 text-zinc-400 border border-zinc-200/70 flex items-center justify-center mb-3.5">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-zinc-900 mb-1">{title}</h3>
      {description && <p className="text-xs text-zinc-500 max-w-sm mb-4">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium transition"
        >
          <Plus className="w-4 h-4" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}

// ==========================================
// LOADING SPINNER
// ==========================================
export function LoadingSpinner({ text = 'Đang tải dữ liệu...' }) {
  return (
    <div className="py-20 flex flex-col items-center justify-center gap-2.5">
      <Loader2 className="w-6 h-6 text-zinc-900 animate-spin" />
      <span className="text-xs font-medium text-zinc-500">{text}</span>
    </div>
  );
}

// Legacy exports compatibility
export const Card = ({ title, children, className = '', action }) => (
  <div className={`bg-white rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 ${className}`}>
    {(title || action) && (
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-zinc-100">
        <h3 className="font-semibold text-zinc-950 text-sm tracking-tight">{title}</h3>
        {action}
      </div>
    )}
    {children}
  </div>
);

export const DataTable = ({ columns, data, keyField = 'id', onRowClick, emptyText = 'Không có dữ liệu' }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm text-zinc-600">
      <thead className="bg-zinc-50 text-[11px] font-semibold uppercase tracking-wide text-zinc-500 border-b border-zinc-200">
        <tr>
          {columns.map((c, i) => (
            <th key={i} className="px-4 py-3">{c.title || c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100">
        {data.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="px-4 py-10 text-center text-xs text-zinc-400">
              {emptyText}
            </td>
          </tr>
        ) : (
          data.map((row, idx) => (
            <tr
              key={row[keyField] || idx}
              onClick={() => onRowClick && onRowClick(row)}
              className={`hover:bg-zinc-50/90 transition ${onRowClick ? 'cursor-pointer' : ''}`}
            >
              {columns.map((col, cIdx) => (
                <td key={cIdx} className="px-4 py-3 text-[13px]">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);
