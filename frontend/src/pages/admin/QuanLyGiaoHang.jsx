import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useToast } from '../../contexts/ThongBaoContext';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import ImageUpload from '../../components/common/ImageUpload';
import {
  Truck,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Edit2,
  PackageCheck
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatCard,
  StatusBadge,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState,
  LoadingSpinner,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

const isHomeDelivery = (type) => ['GIAO_HANG_TAN_NOI', 'GIAO_TAN_NHA'].includes(type);
const isStorePickup = (type) => ['NHAN_TAI_CUA_HANG', 'NHAN_TAI_TRUNG_TAM'].includes(type);

const HOME_DELIVERY_ALLOWED_NEXT = {
  CHO_XAC_NHAN: ['DANG_CHUAN_BI', 'DA_HUY'],
  DANG_CHUAN_BI: ['DANG_GIAO', 'DA_HUY'],
  DANG_GIAO: ['DA_GIAO', 'DA_HUY'],
  DA_GIAO: [],
  DA_HUY: []
};

function parseDeliveryMeta(order) {
  const rawNote = order.ghiChu || '';
  let carrier = 'PetUp Express';
  let expectedDate = order.ngayDat || '';
  let cleanNote = rawNote;

  const carrierMatch = rawNote.match(/\[ĐVVC:\s*([^\]]+)\]/);
  if (carrierMatch) {
    carrier = carrierMatch[1].trim();
    cleanNote = cleanNote.replace(carrierMatch[0], '').trim();
  }
  const dateMatch = rawNote.match(/\[Dự kiến:\s*([^\]]+)\]/);
  if (dateMatch) {
    expectedDate = dateMatch[1].trim();
    cleanNote = cleanNote.replace(dateMatch[0], '').trim();
  } else if (order.ngayDat) {
    try {
      const d = new Date(order.ngayDat);
      d.setDate(d.getDate() + 1);
      expectedDate = d.toISOString().split('T')[0];
    } catch {
      expectedDate = order.ngayDat;
    }
  }

  return { carrier, expectedDate, cleanNote };
}

export default function QuanLyGiaoHang() {
  const { orders, updateOrderDelivery } = useAdminData();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Backend Data & Dynamic Options
  const [deliveriesList, setDeliveriesList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [orderStatusOptions, setOrderStatusOptions] = useState([]);

  // Load status options dynamically
  useEffect(() => {
    let mounted = true;
    apiClient.getTuyChon('trang-thai-don-hang').then((res) => {
      if (mounted && res.success) {
        setOrderStatusOptions(res.data || []);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Fetch delivery orders from backend API
  const fetchDeliveries = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterOrders({
        keyword: searchTerm.trim() || undefined,
        phuongThucNhan: 'GIAO_HANG_TAN_NOI',
        trangThai: activeTab !== 'ALL' ? activeTab : undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        const enriched = (res.data.content || []).map(o => ({
          ...o,
          maDonHang: o.maDonHang || `DH-${String(o.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`,
          khachHang: o.khachHang || o.tenNguoiDat || o.tenNguoiDung || o.tenNguoiNhan || 'Khách hàng',
          soDienThoai: o.soDienThoai || o.sdtNguoiDat || o.soDienThoaiNguoiDung || '',
          ngayDat: o.ngayDat ? String(o.ngayDat).substring(0, 10) : '',
          meta: parseDeliveryMeta(o)
        }));
        setDeliveriesList(enriched);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setDeliveriesList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch {
      if (!silent) {
        setDeliveriesList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, activeTab, currentPage, pageSize]);

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  useRealtimeSync(['orders'], () => {
    fetchDeliveries({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setActiveTab('ALL');
    setCurrentPage(1);
  };

  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [confirmCompleteOrder, setConfirmCompleteOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [deliveryForm, setDeliveryForm] = useState({
    diaChiGiaoHang: '',
    donViVanChuyen: 'PetUp Express',
    ngayGiaoDuKien: '',
    trangThai: 'DANG_GIAO',
    ghiChuGiaoHang: '',
    anhMinhChungGiaoHang: ''
  });

  const counts = useMemo(() => {
    const homeDeliveryOrders = orders
      .filter(o => isHomeDelivery(o.phuongThucNhan) || (!o.phuongThucNhan && !isStorePickup(o.phuongThucNhan)));
    return {
      all: homeDeliveryOrders.length,
      waiting: homeDeliveryOrders.filter(o => ['CHO_XAC_NHAN', 'DANG_CHUAN_BI'].includes(o.trangThai)).length,
      shipping: homeDeliveryOrders.filter(o => o.trangThai === 'DANG_GIAO').length,
      delivered: homeDeliveryOrders.filter(o => o.trangThai === 'DA_GIAO').length,
      cancelled: homeDeliveryOrders.filter(o => o.trangThai === 'DA_HUY').length
    };
  }, [orders]);

  const handleOpenDeliveryModal = (order, presetStatus = null) => {
    const meta = order.meta || parseDeliveryMeta(order);
    setSelectedDelivery(order);
    setDeliveryForm({
      diaChiGiaoHang: order.diaChiGiaoHang || '',
      donViVanChuyen: meta.carrier,
      ngayGiaoDuKien: meta.expectedDate,
      trangThai: presetStatus || order.trangThai,
      ghiChuGiaoHang: meta.cleanNote,
      anhMinhChungGiaoHang: order.anhMinhChungGiaoHang || ''
    });
    setIsDeliveryModalOpen(true);
  };

  const handleSubmitDeliveryUpdate = async (e) => {
    e.preventDefault();
    if (!selectedDelivery) return;

    if (deliveryForm.trangThai === 'DA_GIAO' && !deliveryForm.anhMinhChungGiaoHang?.trim()) {
      showToast('Vui lòng tải lên ảnh minh chứng giao hàng trước khi xác nhận Đã giao!', 'warning');
      return;
    }

    if (deliveryForm.trangThai === 'DA_GIAO' && selectedDelivery.trangThai !== 'DA_GIAO') {
      setConfirmCompleteOrder({
        order: selectedDelivery,
        form: { ...deliveryForm }
      });
      return;
    }

    await performDeliveryUpdate(selectedDelivery.id, deliveryForm);
  };

  const performDeliveryUpdate = async (orderId, form) => {
    setSubmitting(true);
    try {
      const composedNote = `[ĐVVC: ${form.donViVanChuyen}] [Dự kiến: ${form.ngayGiaoDuKien}] ${form.ghiChuGiaoHang || ''}`.trim();
      const res = await updateOrderDelivery(orderId, {
        trangThai: form.trangThai,
        diaChiGiaoHang: form.diaChiGiaoHang,
        ghiChu: composedNote,
        anhMinhChungGiaoHang: form.anhMinhChungGiaoHang?.trim() || undefined
      });
      if (res?.success !== false) {
        setIsDeliveryModalOpen(false);
        setConfirmCompleteOrder(null);
        showToast('Đã cập nhật thông tin giao hàng!', 'success');
        fetchDeliveries();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật giao hàng'), 'error');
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
        title="Giao Hàng"
        icon={Truck}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Chờ giao"
          value={`${counts.waiting} đơn`}
          subtext="Chờ điều phối / đóng gói"
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Đang giao"
          value={`${counts.shipping} đơn`}
          subtext="Đang vận chuyển"
          icon={Truck}
          color="indigo"
        />
        <StatCard
          title="Đã giao"
          value={`${counts.delivered} đơn`}
          subtext="Hoàn tất giao hàng"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Đã hủy"
          value={`${counts.cancelled} đơn`}
          subtext="Đơn giao bị hủy"
          icon={XCircle}
          color="rose"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: 'Tất cả' },
          ...orderStatusOptions.map(opt => ({ id: opt.code, label: opt.label }))
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${activeTab === tab.id
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo mã đơn, người nhận, SĐT hoặc địa chỉ..."
        onReset={handleResetFilter}
      />

      {loading ? (
        <LoadingSpinner text="Đang tải dữ liệu giao hàng..." />
      ) : deliveriesList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy vận đơn"
          description="Chưa có đơn giao hàng phù hợp với bộ lọc"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã đơn</th>
                  <th className="px-4 py-3.5">Người nhận</th>
                  <th className="px-4 py-3.5">Địa chỉ</th>
                  <th className="px-4 py-3.5">Dự kiến giao</th>
                  <th className="px-4 py-3.5">Vận chuyển</th>
                  <th className="px-4 py-3.5 text-right">Giá trị</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {deliveriesList.map((o) => {
                  const statusOpt = orderStatusOptions.find(opt => opt.code === o.trangThai);
                  const statusLabel = statusOpt?.label || o.trangThai;
                  const isLocked = o.trangThai === 'DA_GIAO' || o.trangThai === 'DA_HUY';

                  return (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">{o.maDonHang}</td>
                      <td className="px-4 py-3.5 max-w-[160px]">
                        <div className="font-bold text-slate-800 truncate" title={o.khachHang}>{o.khachHang}</div>
                        <div className="text-slate-500 flex items-center gap-1 mt-0.5 whitespace-nowrap">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{o.soDienThoai || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 max-w-[220px]">
                        <div className="flex items-center gap-1 text-slate-700 font-medium" title={o.diaChiGiaoHang}>
                          <MapPin className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                          <span className="truncate">{o.diaChiGiaoHang}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="text-indigo-700 font-semibold">{o.meta?.expectedDate}</div>
                        <div className="text-[11px] text-slate-400">Đặt: {o.ngayDat}</div>
                      </td>
                      <td className="px-4 py-3.5 max-w-[160px]">
                        <div className="font-medium text-slate-700 truncate" title={o.meta?.carrier}>
                          {o.meta?.carrier}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                        {formatCurrency(o.tongTien)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={o.trangThai} label={statusLabel} />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDeliveryModal(o)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold inline-flex items-center gap-1 transition"
                          >
                            {isLocked ? <Eye className="w-3.5 h-3.5" /> : <Edit2 className="w-3.5 h-3.5" />}
                            <span>{isLocked ? 'Chi tiết' : 'Cập nhật'}</span>
                          </button>

                          {o.trangThai === 'DANG_GIAO' && (
                            <button
                              type="button"
                              onClick={() => handleOpenDeliveryModal(o, 'DA_GIAO')}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 shadow-xs transition"
                              title="Xác nhận đã giao (kèm ảnh minh chứng)"
                            >
                              <PackageCheck className="w-3.5 h-3.5" />
                              <span>Đã giao</span>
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

      {selectedDelivery && (
        <Modal
          isOpen={isDeliveryModalOpen}
          onClose={() => setIsDeliveryModalOpen(false)}
          title={`Giao Hàng: ${selectedDelivery.maDonHang}`}
          size="lg"
        >
          <form onSubmit={handleSubmitDeliveryUpdate} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block">Người nhận:</span>
                <strong className="text-slate-900 text-sm">{selectedDelivery.khachHang}</strong>
                <p className="text-slate-600">SĐT: <strong>{selectedDelivery.soDienThoai}</strong></p>
              </div>
              <div className="sm:text-right">
                <span className="text-slate-400 block">Tổng tiền:</span>
                <strong className="text-emerald-700 text-sm">{formatCurrency(selectedDelivery.tongTien)}</strong>
                <p className="text-slate-600">Ngày đặt: {selectedDelivery.ngayDat}</p>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Địa chỉ nhận hàng *</label>
              <input
                type="text"
                required
                disabled={selectedDelivery.trangThai === 'DA_GIAO' || selectedDelivery.trangThai === 'DA_HUY'}
                value={deliveryForm.diaChiGiaoHang}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, diaChiGiaoHang: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Đơn vị vận chuyển *</label>
                <input
                  type="text"
                  required
                  disabled={selectedDelivery.trangThai === 'DA_GIAO' || selectedDelivery.trangThai === 'DA_HUY'}
                  value={deliveryForm.donViVanChuyen}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, donViVanChuyen: e.target.value })}
                  placeholder="PetUp Express..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ngày giao dự kiến *</label>
                <input
                  type="date"
                  required
                  disabled={selectedDelivery.trangThai === 'DA_GIAO' || selectedDelivery.trangThai === 'DA_HUY'}
                  value={deliveryForm.ngayGiaoDuKien}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, ngayGiaoDuKien: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Trạng thái *</label>
                <select
                  disabled={selectedDelivery.trangThai === 'DA_GIAO' || selectedDelivery.trangThai === 'DA_HUY'}
                  value={deliveryForm.trangThai}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, trangThai: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-semibold"
                >
                  {[selectedDelivery.trangThai, ...(HOME_DELIVERY_ALLOWED_NEXT[selectedDelivery.trangThai] || [])].map((code) => {
                    const opt = orderStatusOptions.find((st) => st.code === code);
                    return (
                      <option key={code} value={code}>{opt?.label || code}</option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Ghi chú</label>
              <textarea
                rows="3"
                disabled={selectedDelivery.trangThai === 'DA_GIAO' || selectedDelivery.trangThai === 'DA_HUY'}
                value={deliveryForm.ghiChuGiaoHang}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, ghiChuGiaoHang: e.target.value })}
                placeholder="Ghi chú vận chuyển..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            {selectedDelivery.trangThai === 'DA_GIAO' || selectedDelivery.trangThai === 'DA_HUY' ? (
              selectedDelivery.anhMinhChungGiaoHang && (
                <div className="space-y-1.5">
                  <span className="block font-bold text-slate-700">Ảnh minh chứng giao hàng:</span>
                  <img
                    src={selectedDelivery.anhMinhChungGiaoHang}
                    alt="Ảnh minh chứng giao hàng"
                    className="h-44 w-auto rounded-xl object-cover border border-slate-200"
                  />
                </div>
              )
            ) : (
              (deliveryForm.trangThai === 'DA_GIAO' || deliveryForm.anhMinhChungGiaoHang) && (
                <ImageUpload
                  label="Ảnh minh chứng giao hàng"
                  required={deliveryForm.trangThai === 'DA_GIAO'}
                  value={deliveryForm.anhMinhChungGiaoHang}
                  onChange={(val) => setDeliveryForm({ ...deliveryForm, anhMinhChungGiaoHang: val })}
                />
              )
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDeliveryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
              >
                Đóng
              </button>
              {selectedDelivery.trangThai !== 'DA_GIAO' && selectedDelivery.trangThai !== 'DA_HUY' && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu cập nhật'}
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}

      <ConfirmModal
        isOpen={Boolean(confirmCompleteOrder)}
        onClose={() => setConfirmCompleteOrder(null)}
        onConfirm={() =>
          confirmCompleteOrder &&
          performDeliveryUpdate(confirmCompleteOrder.order.id, confirmCompleteOrder.form)
        }
        title="Xác nhận đã giao hàng"
        message={`Xác nhận khách hàng "${confirmCompleteOrder?.order?.khachHang}" đã nhận đơn "${confirmCompleteOrder?.order?.maDonHang}"?`}
        confirmText="Xác nhận"
        isDanger={false}
      />
    </div>
  );
}
