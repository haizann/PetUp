import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import ImageUpload from '../../components/common/ImageUpload';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  HeartHandshake,
  CalendarClock,
  CheckCircle2,
  Clock,
  Phone,
  PawPrint,
  Eye,
  Loader2,
  ShoppingBag,
  Package,
  ArrowRight,
  XCircle
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  Pagination,
  EmptyState,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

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

export default function QuanLyBanGiaoThuCung() {
  const { completeHandover, cancelHandover, refreshData } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isManager = currentUser?.vaiTro === 'QUAN_LY';

  const [handoversList, setHandoversList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [tuKhoa, setTuKhoa] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [trangThaiLoc, setTrangThaiLoc] = useState('ALL');
  const [trangThaiOptions, setTrangThaiOptions] = useState([]);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const res = await apiClient.getTuyChon('trang-thai-ban-giao');
        if (res.success) setTrangThaiOptions(res.data || []);
      } catch (err) {
        console.error('Lỗi khi tải tùy chọn trạng thái bàn giao:', err);
      }
    };
    loadOptions();
  }, []);

  const loadHandovers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterHandovers({
        keyword: tuKhoa.trim() || undefined,
        trangThai: trangThaiLoc !== 'ALL' ? trangThaiLoc : undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        setHandoversList(res.data.content || []);
        setTotalElements(res.data.totalElements || 0);
        setTotalPages(res.data.totalPages || 1);
      } else if (!silent) {
        setHandoversList([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách bàn giao:', err);
      if (!silent) {
        setHandoversList([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tuKhoa, trangThaiLoc, currentPage, pageSize]);

  useEffect(() => {
    loadHandovers();
  }, [loadHandovers]);

  useRealtimeSync(['handovers', 'adoptions', 'orders', 'reports', 'pets'], () => {
    loadHandovers({ silent: true });
  });

  const handleResetFilters = () => {
    setTuKhoa('');
    setTrangThaiLoc('ALL');
    setCurrentPage(1);
  };

  // Modal xác nhận bàn giao thực tế
  const [isConfirmHandoverOpen, setIsConfirmHandoverOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [nextOrdersPrompt, setNextOrdersPrompt] = useState(null);
  const [handoverForm, setHandoverForm] = useState({
    ngayBanGiaoDate: '',
    ngayBanGiaoTime: '',
    ghiChuBanGiao: '',
    duongDanAnh: ''
  });

  const getBundledOrders = (item) =>
    (item?.donHangDiKem || []).filter((o) => o && o.trangThai !== 'DA_HUY');

  const getPendingBundledOrders = (item) =>
    getBundledOrders(item).filter((o) => o.trangThai !== 'DA_GIAO');

  const shortOrderCode = (id) => {
    if (!id) return 'DH---';
    return 'DH-' + String(id).replace(/-/g, '').substring(0, 6).toUpperCase();
  };

  // Modal chi tiết bàn giao
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Modal hủy lịch hẹn / bàn giao (Quản lý)
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const handleOpenCancelHandover = (item) => {
    setSelectedItem(item);
    setCancelReason('');
    setIsCancelModalOpen(true);
  };

  const handleSubmitCancelHandover = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy bàn giao!', 'warning');
      return;
    }
    const targetId = selectedItem.id || selectedItem.hoSoNhanNuoiId;
    setSubmitting(true);
    try {
      const res = await cancelHandover(targetId, cancelReason.trim());
      if (res?.success !== false) {
        setIsCancelModalOpen(false);
        setSelectedItem(null);
        await loadHandovers();
        if (refreshData) await refreshData();
        showToast('Đã hủy bàn giao, mở lại bài đăng và đưa thú cưng về trạng thái Chờ nhận nuôi!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể hủy phiếu bàn giao'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenConfirmHandover = useCallback((item) => {
    if (item.trangThai === 'DA_BAN_GIAO' || item.trangThaiHoSo === 'DA_BAN_GIAO') {
      showToast('Đơn này đã được xác nhận bàn giao trước đó!', 'info');
      return;
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const currentDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const currentTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

    setSelectedItem(item);
    setHandoverForm({
      ngayBanGiaoDate: currentDate,
      ngayBanGiaoTime: currentTime,
      ghiChuBanGiao: '',
      duongDanAnh: item.duongDanAnh || ''
    });
    setIsConfirmHandoverOpen(true);
  }, [showToast]);

  // Hỗ trợ QUAN_LY nhảy thẳng từ trang Đơn hàng sang phiếu bàn giao thú cưng tương ứng (?hoSoId=...)
  useEffect(() => {
    const targetHoSoId = searchParams.get('hoSoId');
    if (!targetHoSoId) return;
    let cancelled = false;
    apiClient.getHandoverByHoSo(targetHoSoId).then((res) => {
      if (cancelled) return;
      if (res?.success && res?.data) {
        const item = res.data;
        const completed = item.trangThai === 'DA_BAN_GIAO' || item.trangThaiHoSo === 'DA_BAN_GIAO';
        if (completed) {
          setSelectedItem(item);
          setIsDetailModalOpen(true);
        } else {
          handleOpenConfirmHandover(item);
        }
      }
      setSearchParams({}, { replace: true });
    });
    return () => { cancelled = true; };
  }, [searchParams, setSearchParams, handleOpenConfirmHandover]);

  const handleSubmitConfirmHandover = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!handoverForm.ngayBanGiaoDate || !handoverForm.ngayBanGiaoTime) {
      showToast('Vui lòng chọn ngày và giờ bàn giao!', 'warning');
      return;
    }

    const pendingOrders = getPendingBundledOrders(selectedItem);
    const petName = selectedItem.tenThuCung;
    const adopterName = selectedItem.tenNguoiNhan;
    const ngayBanGiaoThucTe = `${handoverForm.ngayBanGiaoDate}T${handoverForm.ngayBanGiaoTime}:00`;
    const targetId = selectedItem.id || selectedItem.hoSoNhanNuoiId;

    setSubmitting(true);
    try {
      const res = await completeHandover(targetId, {
        hoSoNhanNuoiId: selectedItem.hoSoNhanNuoiId,
        ngayBanGiaoThucTe,
        ghiChuBanGiao: handoverForm.ghiChuBanGiao.trim() || null,
        duongDanAnh: handoverForm.duongDanAnh || null
      });

      if (res?.success !== false) {
        const freshPendingOrders = getPendingBundledOrders(res?.data || selectedItem);
        const ordersToConfirm = freshPendingOrders.length > 0 ? freshPendingOrders : pendingOrders;
        setIsConfirmHandoverOpen(false);
        setSelectedItem(null);
        await loadHandovers();
        if (refreshData) refreshData();
        showToast(
          `Đã xác nhận bàn giao bé ${petName} cho ${adopterName}!`,
          'success'
        );
        if (isManager && ordersToConfirm.length > 0) {
          setNextOrdersPrompt({
            petName,
            adopterName,
            orders: ordersToConfirm
          });
        }
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xác nhận bàn giao'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const shortCode = (id) => {
    if (!id) return 'HS---';
    return 'HS-' + String(id).replace(/-/g, '').substring(0, 6).toUpperCase();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bàn Giao Thú Cưng"
        icon={HeartHandshake}
      />

      <SearchFilterBar
        searchValue={tuKhoa}
        onSearchChange={(val) => { setTuKhoa(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo mã đơn, tên người nhận, SĐT, thú cưng..."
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

      {handoversList.length === 0 ? (
        <EmptyState
          title="Chưa có phiếu bàn giao"
          description="Danh sách các đơn đã duyệt chờ bàn giao sẽ hiển thị tại đây"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã đơn</th>
                  <th className="px-4 py-3.5">Thú cưng</th>
                  <th className="px-4 py-3.5">Người nhận</th>
                  <th className="px-4 py-3.5">Lịch hẹn</th>
                  <th className="px-4 py-3.5">Ngày bàn giao</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {handoversList.map((item) => {
                  const isCompleted = item.trangThai === 'DA_BAN_GIAO' || item.trangThaiHoSo === 'DA_BAN_GIAO';

                  return (
                    <tr key={item.hoSoNhanNuoiId || item.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-slate-700" title={item.hoSoNhanNuoiId}>
                        {shortCode(item.hoSoNhanNuoiId)}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {item.hinhAnhThuCung ? (
                            <img
                              src={item.hinhAnhThuCung}
                              alt={item.tenThuCung}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                              <PawPrint className="w-5 h-5" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-800">{item.tenThuCung}</div>
                            <div className="text-[11px] text-slate-400">{item.loaiThuCung || 'Thú cưng'}</div>
                            {getBundledOrders(item).length > 0 && (() => {
                              const orders = getBundledOrders(item);
                              const pendingCount = orders.filter((o) => o.trangThai !== 'DA_GIAO').length;
                              const totalSp = orders.reduce((sum, o) => sum + Number(o.tongSoSanPham || 0), 0);
                              return (
                                <span
                                  className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    pendingCount > 0
                                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                                      : 'bg-teal-50 text-teal-700 border-teal-200'
                                  }`}
                                >
                                  <ShoppingBag className="w-3 h-3" />
                                  <span>
                                    {orders.length} đơn kèm ({totalSp} SP){pendingCount > 0 ? ' • Giao cùng' : ' • Đã giao'}
                                  </span>
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-slate-800">{item.tenNguoiNhan}</div>
                        <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{item.soDienThoaiNguoiNhan || '—'}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {item.ngayHen ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                              <CalendarClock className="w-3 h-3 text-indigo-600" />
                              <span>{formatDateTimeVN(item.ngayHen)}</span>
                            </span>
                            {item.ghiChuHen && (
                              <div className="text-[11px] text-slate-400 max-w-[160px] truncate" title={item.ghiChuHen}>
                                {item.ghiChuHen}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-medium">
                            <Clock className="w-3 h-3" />
                            Chưa hẹn
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {item.ngayBanGiaoThucTe ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{formatDateTimeVN(item.ngayBanGiaoThucTe)}</span>
                            </span>
                            {item.ghiChuBanGiao && (
                              <div className="text-[11px] text-slate-500 max-w-[160px] truncate" title={item.ghiChuBanGiao}>
                                {item.ghiChuBanGiao}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isCompleted ? (
                          <StatusBadge status="DA_BAN_GIAO" label="Đã bàn giao" />
                        ) : (item.trangThai === 'DA_HUY' || item.trangThaiHoSo === 'DA_HUY') ? (
                          <div className="space-y-1">
                            <StatusBadge status="DA_HUY" label="Đã hủy" />
                            {item.lyDoHuy && (
                              <div className="text-[11px] text-rose-700 max-w-[170px] truncate" title={item.lyDoHuy}>
                                Lý do: {item.lyDoHuy}
                              </div>
                            )}
                          </div>
                        ) : (
                          <StatusBadge status="CHO_BAN_GIAO" label="Chờ bàn giao" />
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItem(item);
                              setIsDetailModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {!isCompleted && item.trangThai !== 'DA_HUY' && item.trangThaiHoSo !== 'DA_HUY' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenConfirmHandover(item)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1 shadow-xs transition"
                                title="Xác nhận bàn giao"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Bàn giao</span>
                              </button>

                              {isManager && Boolean(item.ngayHen) && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenCancelHandover(item)}
                                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 rounded-lg font-semibold flex items-center gap-1 transition"
                                  title="Hủy bàn giao đã lên lịch"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Hủy</span>
                                </button>
                              )}
                            </>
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

      {/* MODAL XÁC NHẬN BÀN GIAO THÚ CƯNG */}
      {selectedItem && (() => {
        const bundledOrders = getBundledOrders(selectedItem);
        const pendingBundled = getPendingBundledOrders(selectedItem);
        const hasPendingProducts = pendingBundled.length > 0;

        return (
          <Modal
            isOpen={isConfirmHandoverOpen}
            onClose={() => setIsConfirmHandoverOpen(false)}
            title="Xác Nhận Bàn Giao"
            size={bundledOrders.length > 0 ? 'lg' : 'md'}
          >
            <form onSubmit={handleSubmitConfirmHandover} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3">
                {selectedItem.hinhAnhThuCung ? (
                  <img
                    src={selectedItem.hinhAnhThuCung}
                    alt={selectedItem.tenThuCung}
                    className="w-12 h-12 rounded-xl object-cover border border-emerald-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <PawPrint className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <span className="text-[11px] text-slate-500">Mã đơn: <strong>{shortCode(selectedItem.hoSoNhanNuoiId)}</strong></span>
                  <h4 className="font-extrabold text-sm text-emerald-950">
                    {selectedItem.tenThuCung} → {selectedItem.tenNguoiNhan}
                  </h4>
                  <p className="text-slate-600">SĐT: <strong>{selectedItem.soDienThoaiNguoiNhan}</strong></p>
                </div>
              </div>

              {selectedItem.ngayHen && (
                <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-indigo-900 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-medium">
                    <CalendarClock className="w-4 h-4 text-indigo-600" />
                    Lịch hẹn:
                  </span>
                  <strong>{formatDateTimeVN(selectedItem.ngayHen)}</strong>
                </div>
              )}

              {bundledOrders.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-extrabold text-amber-900">
                      <ShoppingBag className="w-4 h-4 text-amber-700" />
                      <span>Đơn hàng sản phẩm đi kèm ({bundledOrders.length})</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {bundledOrders.map((order) => (
                      <div key={order.id} className="p-2.5 rounded-lg bg-white border border-amber-200/80 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-800">{shortOrderCode(order.id)}</span>
                          <div className="flex items-center gap-1.5">
                            <StatusBadge status={order.trangThai} />
                            <StatusBadge status={order.trangThaiThanhToan} />
                            <strong className="text-emerald-700">{formatCurrency(order.tongTien)}</strong>
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-600 space-y-0.5">
                          {(order.chiTietDonHangs || []).map((ct, idx) => (
                            <div key={ct.id || idx} className="flex items-center justify-between gap-2">
                              <span className="truncate">• {ct.tenSanPham}</span>
                              <strong className="flex-shrink-0 text-slate-800">× {ct.soLuong}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ngày bàn giao *</label>
                  <input
                    type="date"
                    required
                    value={handoverForm.ngayBanGiaoDate}
                    onChange={(e) => setHandoverForm({ ...handoverForm, ngayBanGiaoDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Giờ bàn giao *</label>
                  <input
                    type="time"
                    required
                    value={handoverForm.ngayBanGiaoTime}
                    onChange={(e) => setHandoverForm({ ...handoverForm, ngayBanGiaoTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ghi chú bàn giao</label>
                <textarea
                  rows="2"
                  value={handoverForm.ghiChuBanGiao}
                  onChange={(e) => setHandoverForm({ ...handoverForm, ghiChuBanGiao: e.target.value })}
                  placeholder="Ghi chú biên bản bàn giao..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
                />
              </div>

              <ImageUpload
                label="Ảnh bàn giao thú cưng"
                value={handoverForm.duongDanAnh}
                onChange={(val) => setHandoverForm({ ...handoverForm, duongDanAnh: val })}
              />

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsConfirmHandoverOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs transition disabled:opacity-50"
                >
                  {submitting ? 'Đang xử lý...' : 'Xác nhận bàn giao'}
                </button>
              </div>
            </form>
          </Modal>
        );
      })()}

      {/* MODAL CHI TIẾT ĐƠN & LỊCH BÀN GIAO */}
      {selectedItem && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Chi Tiết Bàn Giao: ${shortCode(selectedItem.hoSoNhanNuoiId)}`}
          size="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200">
                  Người nhận nuôi
                </h4>
                <p>Họ tên: <strong>{selectedItem.tenNguoiNhan}</strong></p>
                <p>SĐT: <strong>{selectedItem.soDienThoaiNguoiNhan}</strong></p>
                <p>Email: <strong>{selectedItem.emailNguoiNhan || '—'}</strong></p>
                <p>Địa chỉ: <strong>{selectedItem.diaChiNguoiNhan || 'Đà Nẵng'}</strong></p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200">
                  Thú cưng
                </h4>
                <div className="flex items-center gap-3 pt-1">
                  {selectedItem.hinhAnhThuCung && (
                    <img
                      src={selectedItem.hinhAnhThuCung}
                      alt={selectedItem.tenThuCung}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                    />
                  )}
                  <div>
                    <p className="font-extrabold text-sm text-slate-800">{selectedItem.tenThuCung}</p>
                    <p className="text-slate-500">{selectedItem.loaiThuCung || 'Chó/Mèo'}</p>
                  </div>
                </div>
              </div>
            </div>

            {(() => {
              const isDetailCompleted =
                selectedItem.trangThai === 'DA_BAN_GIAO' || selectedItem.trangThaiHoSo === 'DA_BAN_GIAO';
              const isDetailCancelled =
                selectedItem.trangThai === 'DA_HUY' || selectedItem.trangThaiHoSo === 'DA_HUY';
              const cancelledBy =
                selectedItem.tenNguoiHuy || selectedItem.tenNguoiDuyet || selectedItem.tenNguoiBanGiao || '—';
              const handedOverBy =
                selectedItem.tenNguoiBanGiao || selectedItem.tenNguoiDuyet || '—';

              return (
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Trạng thái:</span>
                    {isDetailCompleted ? (
                      <StatusBadge status="DA_BAN_GIAO" label="Đã bàn giao" />
                    ) : isDetailCancelled ? (
                      <StatusBadge status="DA_HUY" label="Đã hủy" />
                    ) : (
                      <StatusBadge status="CHO_BAN_GIAO" label="Chờ bàn giao" />
                    )}
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Lịch hẹn:</span>
                    <strong className="text-indigo-800">
                      {selectedItem.ngayHen ? formatDateTimeVN(selectedItem.ngayHen) : 'Chưa đặt lịch'}
                    </strong>
                  </div>

                  {selectedItem.ghiChuHen && !isDetailCompleted && (
                    <div className="flex items-start justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Ghi chú hẹn:</span>
                      <span className="text-slate-700 font-medium text-right ml-4">{selectedItem.ghiChuHen}</span>
                    </div>
                  )}

                  {isDetailCancelled ? (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-rose-200/70">
                        <span className="text-rose-700 font-semibold">Người hủy:</span>
                        <strong className="text-rose-950">{cancelledBy}</strong>
                      </div>
                      <div>
                        <span className="font-semibold text-rose-700 block mb-0.5">Lý do hủy:</span>
                        <p className="text-xs text-rose-950 whitespace-pre-line">
                          {selectedItem.lyDoHuy || 'Không có lý do cụ thể'}
                        </p>
                      </div>
                    </div>
                  ) : isDetailCompleted ? (
                    <>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Người bàn giao:</span>
                        <strong className="text-slate-800">{handedOverBy}</strong>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Ngày bàn giao:</span>
                        <strong className="text-emerald-800">
                          {selectedItem.ngayBanGiaoThucTe ? formatDateTimeVN(selectedItem.ngayBanGiaoThucTe) : '—'}
                        </strong>
                      </div>
                      {selectedItem.ghiChuBanGiao && (
                        <div className="flex items-start justify-between py-1 border-b border-slate-100">
                          <span className="text-slate-500">Ghi chú bàn giao:</span>
                          <span className="text-slate-700 font-medium text-right ml-4">{selectedItem.ghiChuBanGiao}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {selectedItem.tenNguoiDuyet && (
                        <div className="flex items-center justify-between py-1 border-b border-slate-100">
                          <span className="text-slate-500">Người duyệt / phụ trách:</span>
                          <strong className="text-slate-800">{selectedItem.tenNguoiDuyet}</strong>
                        </div>
                      )}
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Ngày bàn giao:</span>
                        <span className="text-slate-400">Chưa bàn giao</span>
                      </div>
                    </>
                  )}

                  {(selectedItem.duongDanAnh || selectedItem.anhBanGiaoSanPham) && (
                    <div
                      className={`pt-2 grid grid-cols-1 gap-4 ${
                        selectedItem.duongDanAnh && selectedItem.anhBanGiaoSanPham ? 'sm:grid-cols-2' : ''
                      }`}
                    >
                      {selectedItem.duongDanAnh && (
                        <div>
                          <span className="text-slate-500 font-semibold block mb-1.5">Ảnh bàn giao thú cưng:</span>
                          <a href={selectedItem.duongDanAnh} target="_blank" rel="noreferrer" title="Bấm để xem ảnh lớn">
                            <img
                              src={selectedItem.duongDanAnh}
                              alt="Ảnh bàn giao thú cưng"
                              className="h-52 w-full rounded-xl object-cover border border-slate-200 hover:opacity-95 transition"
                            />
                          </a>
                        </div>
                      )}
                      {selectedItem.anhBanGiaoSanPham && (
                        <div>
                          <span className="text-slate-500 font-semibold block mb-1.5">Ảnh bàn giao sản phẩm đi kèm:</span>
                          <a href={selectedItem.anhBanGiaoSanPham} target="_blank" rel="noreferrer" title="Bấm để xem ảnh lớn">
                            <img
                              src={selectedItem.anhBanGiaoSanPham}
                              alt="Ảnh bàn giao sản phẩm"
                              className="h-52 w-full rounded-xl object-cover border border-amber-200 hover:opacity-95 transition"
                            />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {getBundledOrders(selectedItem).length > 0 && (
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2.5">
                <h4 className="font-bold text-amber-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5 pb-1 border-b border-amber-200/70">
                  <Package className="w-4 h-4 text-amber-700" />
                  <span>Đơn hàng sản phẩm đi kèm ({getBundledOrders(selectedItem).length})</span>
                </h4>
                <div className="space-y-2">
                  {getBundledOrders(selectedItem).map((order) => (
                    <div key={order.id} className="p-3 rounded-xl bg-white border border-amber-200/70 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-800">{shortOrderCode(order.id)}</span>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={order.trangThai} />
                          <StatusBadge status={order.trangThaiThanhToan} />
                          <strong className="text-emerald-700">{formatCurrency(order.tongTien)}</strong>
                          {isManager && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsDetailModalOpen(false);
                                navigate(`/admin/orders?orderId=${order.id}`);
                              }}
                              className="ml-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <span>{order.trangThai === 'DA_GIAO' ? 'Xem đơn' : 'Xác nhận đơn'}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        {(order.chiTietDonHangs || []).map((ct, idx) => (
                          <div key={ct.id || idx} className="flex items-center justify-between gap-2">
                            <span>• {ct.tenSanPham}</span>
                            <strong className="text-slate-800">× {ct.soLuong}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL HỦY LỊCH HẸN / BÀN GIAO (QUẢN LÝ) */}
      {selectedItem && (
        <Modal
          isOpen={isCancelModalOpen}
          onClose={() => setIsCancelModalOpen(false)}
          title="Hủy Bàn Giao / Đơn Nhận Nuôi"
          size="md"
        >
          <form onSubmit={handleSubmitCancelHandover} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
              <p className="font-bold">
                Xác nhận hủy đơn nhận nuôi {shortCode(selectedItem.hoSoNhanNuoiId)} của{' '}
                <strong>{selectedItem.tenNguoiNhan}</strong> đối với thú cưng <strong>{selectedItem.tenThuCung}</strong>?
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Lý do hủy *</label>
              <textarea
                rows="3"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Nhập lý do hủy đơn / hủy bàn giao"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500 text-sm"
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
                type="submit"
                disabled={submitting || !cancelReason.trim()}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold transition disabled:opacity-50"
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận hủy'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL CHUYỂN NHANH SANG QUẢN LÝ ĐƠN HÀNG DÀNH RIÊNG CHO QUẢN LÝ */}
      {isManager && nextOrdersPrompt && (
        <Modal
          isOpen={Boolean(nextOrdersPrompt)}
          onClose={() => setNextOrdersPrompt(null)}
          title="Chuyển sang xác nhận Đơn hàng đi kèm"
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-extrabold text-sm text-emerald-900">
                  Đã xác nhận bàn giao bé {nextOrdersPrompt.petName}!
                </h4>
                <p className="text-emerald-800">
                  Hồ sơ này còn <strong>{nextOrdersPrompt.orders.length}</strong> đơn hàng sản phẩm đi kèm chưa hoàn tất. Bạn có muốn chuyển sang trang Quản lý Đơn hàng để xác nhận ngay không?
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {nextOrdersPrompt.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{shortOrderCode(ord.id)}</span>
                      <StatusBadge status={ord.trangThai} />
                    </div>
                    <p className="text-slate-600">
                      Tổng tiền: <strong className="text-emerald-700">{formatCurrency(ord.tongTien)}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNextOrdersPrompt(null);
                      navigate(`/admin/orders?orderId=${ord.id}`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs transition flex-shrink-0"
                  >
                    <span>Xác nhận đơn</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setNextOrdersPrompt(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Để sau
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
