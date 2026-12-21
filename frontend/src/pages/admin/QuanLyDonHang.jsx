import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import ImageUpload from '../../components/common/ImageUpload';
import {
  ShoppingCart,
  Truck,
  Building,
  Eye,
  User,
  Package,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  ArrowRight,
  Loader2,
  HeartHandshake
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState,
  LoadingSpinner,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=600&auto=format&fit=crop&q=80';

const PAYMENT_METHOD_LABELS = {
  TIEN_MAT: 'Tiền mặt (COD)',
  TIEN_MAT_KHI_NHAN: 'Tiền mặt khi nhận',
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  VN_PAY: 'Ngân hàng NCB (Online)',
  VI_DIEN_TU: 'Ví điện tử'
};

const ORDER_STATUS_LABELS = {
  CHO_XAC_NHAN: 'Chờ xác nhận',
  DANG_CHUAN_BI: 'Đang chuẩn bị',
  CHO_GIAO: 'Chờ bàn giao',
  DANG_GIAO: 'Đang giao',
  DA_GIAO: 'Đã giao',
  DA_HUY: 'Đã hủy'
};

const getOrderCode = (order) =>
  order?.maDonHang || `DH-${String(order?.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`;

const isHomeDelivery = (type) => ['GIAO_HANG_TAN_NOI', 'GIAO_TAN_NHA'].includes(type);
const isStorePickup = (type) => ['NHAN_TAI_CUA_HANG', 'NHAN_TAI_TRUNG_TAM'].includes(type);

const isPickupOrder = (order) =>
  isStorePickup(order?.phuongThucNhan) ||
  order?.loaiDonHang === 'MUA_KEM_NHAN_NUOI';

const isBundleOrder = (order) =>
  order?.loaiDonHang === 'MUA_KEM_NHAN_NUOI' &&
  Boolean(order?.hoSoNhanNuoiId);

// Luồng chuyển trạng thái 1 chiều riêng biệt cho Đơn nhận tại cửa hàng vs Đơn giao hàng tận nơi
const getAllowedNextStatuses = (order) => {
  if (!order) return [];
  const pickup = isPickupOrder(order);
  switch (order.trangThai) {
    case 'CHO_XAC_NHAN':
      return ['DANG_CHUAN_BI', 'DA_HUY'];
    case 'DANG_CHUAN_BI':
      return pickup ? ['CHO_GIAO', 'DA_HUY'] : ['DANG_GIAO', 'DA_HUY'];
    case 'CHO_GIAO':
      return pickup ? ['DA_GIAO', 'DA_HUY'] : [];
    case 'DANG_GIAO':
      return ['DA_GIAO', 'DA_HUY'];
    default:
      return [];
  }
};

const getProgressSteps = (order) =>
  isPickupOrder(order)
    ? ['CHO_XAC_NHAN', 'DANG_CHUAN_BI', 'CHO_GIAO', 'DA_GIAO']
    : ['CHO_XAC_NHAN', 'DANG_CHUAN_BI', 'DANG_GIAO', 'DA_GIAO'];

const getStepActionConfig = (order) => {
  if (!order) return null;
  const pickup = isPickupOrder(order);
  const bundle = isBundleOrder(order);
  switch (order.trangThai) {
    case 'CHO_XAC_NHAN':
      return {
        nextStatus: 'DANG_CHUAN_BI',
        label: 'Xác nhận đơn hàng',
        helper: 'Xác nhận đơn và chuyển sang bước Đang chuẩn bị hàng',
        icon: CheckCircle2,
        btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white'
      };
    case 'DANG_CHUAN_BI':
      if (pickup) {
        return {
          nextStatus: 'CHO_GIAO',
          label: 'Chờ bàn giao',
          helper: bundle
            ? 'Đã đóng gói xong — giữ hàng tại cửa hàng chờ bàn giao cùng thú cưng'
            : 'Đã đóng gói xong — giữ hàng tại cửa hàng chờ khách đến nhận',
          icon: Building,
          btnClass: 'bg-teal-600 hover:bg-teal-700 text-white'
        };
      }
      return {
        nextStatus: 'DANG_GIAO',
        label: 'Giao hàng',
        helper: 'Đã đóng gói xong — bắt đầu giao đơn hàng cho đơn vị vận chuyển',
        icon: Truck,
        btnClass: 'bg-blue-600 hover:bg-blue-700 text-white'
      };
    case 'CHO_GIAO':
      return {
        nextStatus: 'DA_GIAO',
        label: 'Xác nhận đã giao sản phẩm',
        helper: 'Tải lên ảnh minh chứng giao hàng để xác nhận đã bàn giao sản phẩm cho khách',
        icon: CheckCircle2,
        btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white'
      };
    case 'DANG_GIAO':
      return {
        nextStatus: 'DA_GIAO',
        label: 'Xác nhận đã giao',
        helper: 'Tải lên ảnh minh chứng giao hàng để xác nhận hoàn tất đơn hàng',
        icon: CheckCircle2,
        btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white'
      };
    default:
      return null;
  }
};

export default function QuanLyDonHang() {
  const { updateOrderStatus, updateOrderPayment } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isManager = currentUser?.vaiTro === 'QUAN_LY' || currentUser?.vaiTro === 'ADMIN';

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterPayment, setFilterPayment] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Backend Data & Dynamic Options
  const [ordersList, setOrdersList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const [orderStatusOptions, setOrderStatusOptions] = useState([]);
  const [paymentStatusOptions, setPaymentStatusOptions] = useState([]);
  const [pickupMethodOptions, setPickupMethodOptions] = useState([]);

  // Load dynamic options from backend
  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiClient.getTuyChon('trang-thai-don-hang'),
      apiClient.getTuyChon('trang-thai-thanh-toan'),
      apiClient.getTuyChon('phuong-thuc-nhan')
    ]).then(([orderStRes, payStRes, pickupRes]) => {
      if (mounted) {
        if (orderStRes.success) setOrderStatusOptions(orderStRes.data || []);
        if (payStRes.success) setPaymentStatusOptions(payStRes.data || []);
        if (pickupRes.success) setPickupMethodOptions(pickupRes.data || []);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Fetch orders from backend API
  const fetchOrders = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterOrders({
        keyword: searchTerm.trim() || undefined,
        trangThai: filterStatus !== 'ALL' ? filterStatus : undefined,
        trangThaiThanhToan: filterPayment !== 'ALL' ? filterPayment : undefined,
        phuongThucNhan: filterType !== 'ALL' ? filterType : undefined,
        tuNgay: filterDateFrom || undefined,
        denNgay: filterDateTo || undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        setOrdersList(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setOrdersList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch {
      if (!silent) {
        setOrdersList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterStatus, filterPayment, filterType, filterDateFrom, filterDateTo, currentPage, pageSize]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useRealtimeSync(['orders', 'products', 'adoptions'], () => {
    fetchOrders({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterType('ALL');
    setFilterStatus('ALL');
    setFilterPayment('ALL');
    setFilterDateFrom('');
    setFilterDateTo('');
    setCurrentPage(1);
  };

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [pendingStatusAction, setPendingStatusAction] = useState(null);
  const [deliveryProofOrder, setDeliveryProofOrder] = useState(null);
  const [deliveryProofPhoto, setDeliveryProofPhoto] = useState('');
  const [nextHandoverPrompt, setNextHandoverPrompt] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Hỗ trợ QUAN_LY nhảy thẳng từ trang Bàn giao thú cưng sang chi tiết đơn hàng đi kèm (?orderId=...)
  useEffect(() => {
    const targetOrderId = searchParams.get('orderId');
    if (!targetOrderId) return;
    let cancelled = false;
    apiClient.getOrderById(targetOrderId).then((res) => {
      if (cancelled) return;
      if (res?.success && res?.data) {
        setSelectedOrder(res.data);
        setIsDetailModalOpen(true);
      }
      setSearchParams({}, { replace: true });
    });
    return () => { cancelled = true; };
  }, [searchParams, setSearchParams]);

  const handleOpenDetail = (order) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  const requestStatusChange = (order, nextStatus) => {
    if (!order || order.trangThai === nextStatus) return;
    const allowed = getAllowedNextStatuses(order);
    if (!allowed.includes(nextStatus)) {
      showToast('Không thể chuyển sang trạng thái này. Vui lòng thực hiện đúng theo từng bước!', 'warning');
      return;
    }
    if (nextStatus === 'DA_GIAO') {
      setDeliveryProofOrder(order);
      setDeliveryProofPhoto(order.anhMinhChungGiaoHang || '');
      return;
    }
    if (nextStatus === 'DA_HUY') {
      setPendingStatusAction({ order, nextStatus });
    } else {
      executeStatusChange(order.id, nextStatus);
    }
  };

  const executeStatusChange = async (orderId, newStatus, proofPhoto = null, sourceOrder = null) => {
    setUpdatingStatus(true);
    try {
      const res = await updateOrderStatus(orderId, newStatus, proofPhoto);
      if (res?.success !== false) {
        const opt = orderStatusOptions.find(o => o.code === newStatus);
        const label = ORDER_STATUS_LABELS[newStatus] || opt?.label || newStatus;
        showToast(`Đã cập nhật trạng thái đơn sang "${label}"!`, 'success');
        fetchOrders();

        const updatedOrder =
          res?.data && typeof res.data === 'object'
            ? { ...(sourceOrder || selectedOrder || {}), ...res.data }
            : {
                ...(sourceOrder || selectedOrder || {}),
                id: orderId,
                trangThai: newStatus,
                anhMinhChungGiaoHang: proofPhoto || sourceOrder?.anhMinhChungGiaoHang || selectedOrder?.anhMinhChungGiaoHang
              };

        if (selectedOrder && String(selectedOrder.id) === String(orderId)) {
          setSelectedOrder(prev => {
            if (res?.data && typeof res.data === 'object') {
              return { ...prev, ...res.data };
            }
            return {
              ...prev,
              trangThai: newStatus,
              anhMinhChungGiaoHang: proofPhoto || prev.anhMinhChungGiaoHang,
              trangThaiThanhToan:
                newStatus === 'DA_GIAO' && ['TIEN_MAT', 'TIEN_MAT_KHI_NHAN'].includes(prev.phuongThucThanhToan)
                  ? 'DA_THANH_TOAN'
                  : newStatus === 'DA_HUY' && prev.trangThaiThanhToan === 'DA_THANH_TOAN'
                    ? 'DA_HOAN_TIEN'
                    : prev.trangThaiThanhToan
            };
          });
        }
        setDeliveryProofOrder(null);
        setDeliveryProofPhoto('');

        if (
          isManager &&
          newStatus === 'DA_GIAO' &&
          isBundleOrder(updatedOrder) &&
          updatedOrder.hoSoNhanNuoiId &&
          updatedOrder.trangThaiBanGiaoThuCung !== 'DA_BAN_GIAO'
        ) {
          setIsDetailModalOpen(false);
          setNextHandoverPrompt(updatedOrder);
        }
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật trạng thái'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setUpdatingStatus(false);
      setPendingStatusAction(null);
    }
  };

  const handleConfirmDeliveryWithProof = (e) => {
    e.preventDefault();
    if (!deliveryProofOrder) return;
    if (!deliveryProofPhoto || !deliveryProofPhoto.trim()) {
      showToast('Vui lòng tải lên ảnh minh chứng giao hàng trước khi xác nhận Đã giao!', 'warning');
      return;
    }
    executeStatusChange(deliveryProofOrder.id, 'DA_GIAO', deliveryProofPhoto.trim(), deliveryProofOrder);
  };

  const handlePaymentChange = async (orderId, newPaymentStatus) => {
    try {
      const res = await updateOrderPayment(orderId, newPaymentStatus);
      if (res?.success !== false) {
        showToast('Đã cập nhật trạng thái thanh toán!', 'success');
        fetchOrders();
        if (selectedOrder && String(selectedOrder.id) === String(orderId)) {
          setSelectedOrder(prev => ({ ...prev, trangThaiThanhToan: newPaymentStatus }));
        }
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật thanh toán'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Đơn Hàng"
        icon={ShoppingCart}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo mã đơn, khách hàng hoặc SĐT..."
        onReset={handleResetFilter}
      >
        <select
          value={filterType}
          onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none"
        >
          <option value="ALL">Tất cả hình thức nhận</option>
          {pickupMethodOptions.map((p) => (
            <option key={p.code} value={p.code}>{p.label}</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none"
        >
          <option value="ALL">Tất cả trạng thái</option>
          {orderStatusOptions.map((st) => (
            <option key={st.code} value={st.code}>{ORDER_STATUS_LABELS[st.code] || st.label}</option>
          ))}
        </select>

        <select
          value={filterPayment}
          onChange={(e) => { setFilterPayment(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none"
        >
          <option value="ALL">Tất cả thanh toán</option>
          {paymentStatusOptions.map((pay) => (
            <option key={pay.code} value={pay.code}>{pay.label}</option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400">Từ:</span>
          <input
            type="date"
            value={filterDateFrom}
            onChange={(e) => { setFilterDateFrom(e.target.value); setCurrentPage(1); }}
            className="border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50"
          />
          <span className="text-slate-400">Đến:</span>
          <input
            type="date"
            value={filterDateTo}
            onChange={(e) => { setFilterDateTo(e.target.value); setCurrentPage(1); }}
            className="border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50"
          />
        </div>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner text="Đang tải danh sách đơn hàng..." />
      ) : ordersList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy đơn hàng"
          description="Chưa có đơn hàng phù hợp với bộ lọc"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã đơn</th>
                  <th className="px-4 py-3.5">Khách hàng</th>
                  <th className="px-4 py-3.5">Ngày đặt</th>
                  <th className="px-4 py-3.5 text-center">Số SP</th>
                  <th className="px-4 py-3.5 text-right">Tổng tiền</th>
                  <th className="px-4 py-3.5">Thanh toán</th>
                  <th className="px-4 py-3.5">Nhận hàng</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {ordersList.map((o) => {
                  const isLocked = o.trangThai === 'DA_GIAO' || o.trangThai === 'DA_HUY';
                  const homeDeliver = isHomeDelivery(o.phuongThucNhan);
                  const isPriority = o.trangThai === 'CHO_XAC_NHAN';
                  return (
                    <tr
                      key={o.id}
                      className={`transition ${
                        isPriority
                          ? 'bg-amber-50/55 hover:bg-amber-50/85 font-semibold text-slate-900'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td
                        className={`px-4 py-3.5 font-mono whitespace-nowrap ${
                          isPriority
                            ? 'font-extrabold text-slate-950 shadow-[inset_3px_0_0_0_#f59e0b]'
                            : 'font-bold text-slate-800'
                        }`}
                        title={o.id}
                      >
                        <div>{o.maDonHang || `DH-${String(o.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`}</div>
                      </td>
                      <td className="px-4 py-3.5 max-w-[180px]">
                        <div className={`truncate ${isPriority ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-800'}`} title={o.khachHang || o.tenNguoiDung}>
                          {o.khachHang || o.tenNguoiDung || 'Khách hàng'}
                        </div>
                        <div className={`whitespace-nowrap ${isPriority ? 'font-semibold text-slate-700' : 'text-slate-400'}`}>{o.soDienThoai || o.soDienThoaiNguoiDung || '—'}</div>
                      </td>
                      <td className={`px-4 py-3.5 whitespace-nowrap ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                        {o.ngayDat ? String(o.ngayDat).replace('T', ' ').substring(0, 16) : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold ${isPriority ? 'bg-amber-100/80 text-slate-900' : 'bg-slate-100 text-slate-700'}`}>
                          {o.tongSoSanPham || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 text-sm whitespace-nowrap">
                        {formatCurrency(o.tongTien)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="space-y-1">
                          <StatusBadge status={o.trangThaiThanhToan} />
                          <div className={`text-[10px] ${isPriority ? 'font-semibold text-slate-700' : 'text-slate-500'}`}>
                            {PAYMENT_METHOD_LABELS[o.phuongThucThanhToan] || o.phuongThucThanhToan}
                          </div>
                          {o.khachDaChuyenKhoan && o.trangThaiThanhToan === 'CHUA_THANH_TOAN' && (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                              Khách đã báo CK
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {homeDeliver ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                            <Truck className="w-3.5 h-3.5" />
                            Giao tận nơi
                          </span>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                              <Building className="w-3.5 h-3.5" />
                              Nhận tại cửa hàng
                            </span>
                            {o.tenThuCungNhanNuoi && (
                              <div className="text-[10px] font-semibold text-emerald-700">
                                Kèm bé {o.tenThuCungNhanNuoi}
                              </div>
                            )}
                            {o.canChonPhuongAnXuLy && (
                              <div className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded inline-block">
                                Chờ khách chọn xử lý
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isLocked ? (
                          <StatusBadge status={o.trangThai} />
                        ) : o.canChonPhuongAnXuLy ? (
                          <div className="space-y-1">
                            <StatusBadge status={o.trangThai} />
                            <div className="text-[10px] text-amber-700 font-semibold">Đơn nhận nuôi đã hủy</div>
                          </div>
                        ) : (
                          <select
                            value={o.trangThai}
                            disabled={updatingStatus}
                            onChange={(e) => requestStatusChange(o, e.target.value)}
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border bg-white text-slate-800 border-slate-200 hover:border-emerald-400 focus:outline-none disabled:opacity-50"
                          >
                            {[o.trangThai, ...getAllowedNextStatuses(o)].map((code) => {
                              const opt = orderStatusOptions.find((st) => st.code === code);
                              return (
                                <option key={code} value={code}>
                                  {ORDER_STATUS_LABELS[code] || opt?.label || code}
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(o)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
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

      {selectedOrder && (() => {
        const stepAction = getStepActionConfig(selectedOrder);
        const StepActionIcon = stepAction?.icon;
        const canCancelOrder = getAllowedNextStatuses(selectedOrder).includes('DA_HUY');
        const progressSteps = getProgressSteps(selectedOrder);
        const currentStepIndex = progressSteps.indexOf(selectedOrder.trangThai);
        const bundleDetail = isBundleOrder(selectedOrder);

        return (
          <Modal
            isOpen={isDetailModalOpen}
            onClose={() => setIsDetailModalOpen(false)}
            title={`Đơn Hàng: ${getOrderCode(selectedOrder)}`}
            size="xl"
          >
            <div className="space-y-5 text-xs leading-relaxed">
              {/* Tiến trình xử lý đơn hàng & Nút xác nhận theo từng bậc */}
              {selectedOrder.trangThai === 'DA_HUY' ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800">
                  <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                  <div>
                    <div className="font-extrabold text-sm">Đơn hàng đã bị hủy</div>
                    <p className="text-rose-700 text-xs mt-0.5">
                      Tồn kho sản phẩm đã được hoàn lại. Đơn hàng đã khóa và không thể thay đổi trạng thái.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-slate-500">
                      {bundleDetail ? 'Luồng đơn mua kèm thú cưng' : 'Luồng đơn mua lẻ giao tận nơi'}
                    </span>
                    <StatusBadge status={selectedOrder.trangThai} />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {progressSteps.map((stepCode, idx) => {
                      const isDone = currentStepIndex > idx || selectedOrder.trangThai === 'DA_GIAO';
                      const isCurrent = currentStepIndex === idx && selectedOrder.trangThai !== 'DA_GIAO';
                      const stepLabel =
                        stepCode === 'DA_GIAO' && bundleDetail
                          ? 'Đã giao cùng thú cưng'
                          : ORDER_STATUS_LABELS[stepCode];

                      return (
                        <div key={stepCode} className="flex flex-col items-center text-center gap-1.5">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs border-2 transition ${isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : isCurrent
                                ? 'bg-blue-600 border-blue-600 text-white ring-4 ring-blue-100'
                                : 'bg-white border-slate-300 text-slate-400'
                              }`}
                          >
                            {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[11px] font-bold leading-tight ${isDone
                              ? 'text-emerald-700'
                              : isCurrent
                                ? 'text-blue-700'
                                : 'text-slate-400'
                              }`}
                          >
                            {stepLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {selectedOrder.canChonPhuongAnXuLy ? (
                    <div className="pt-3 border-t border-amber-200/80 flex items-center gap-2 text-amber-900 bg-amber-50/70 -mx-4 -mb-4 p-3.5 rounded-b-xl">
                      <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <span className="font-semibold">Đang chờ khách hàng chọn phương án xử lý đơn đi kèm</span>
                    </div>
                  ) : stepAction ? (
                    <div className="pt-3 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-slate-600">
                        <span className="font-bold text-slate-800 block">Bước xử lý tiếp theo:</span>
                        <span>{stepAction.helper}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        {canCancelOrder && (
                          <button
                            type="button"
                            disabled={updatingStatus}
                            onClick={() => requestStatusChange(selectedOrder, 'DA_HUY')}
                            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Hủy đơn</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={updatingStatus}
                          onClick={() => requestStatusChange(selectedOrder, stepAction.nextStatus)}
                          className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 shadow-xs transition disabled:opacity-50 ${stepAction.btnClass}`}
                        >
                          {updatingStatus ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            StepActionIcon && <StepActionIcon className="w-4 h-4" />
                          )}
                          <span>{stepAction.label}</span>
                          {!updatingStatus && <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-200/80 flex items-center gap-2 text-emerald-700 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đơn hàng đã hoàn thành — trạng thái đã được khóa.</span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>Khách hàng</span>
                  </h4>
                  <div className="space-y-1.5 text-slate-600">
                    <div className="flex justify-between">
                      <span>Họ tên:</span>
                      <strong className="text-slate-900">{selectedOrder.khachHang || selectedOrder.tenNguoiDung || 'Khách hàng'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Điện thoại:</span>
                      <strong className="text-slate-900">{selectedOrder.soDienThoai || selectedOrder.soDienThoaiNguoiDung || '—'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Email:</span>
                      <strong className="text-slate-900">{selectedOrder.email || selectedOrder.emailNguoiDung || '—'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Nhận hàng:</span>
                      <strong className="text-indigo-700">
                        {isHomeDelivery(selectedOrder.phuongThucNhan) ? 'Giao tận nơi' : 'Nhận tại cửa hàng'}
                      </strong>
                    </div>
                    {isHomeDelivery(selectedOrder.phuongThucNhan) && (
                      <div className="flex justify-between gap-4 pt-1 border-t border-slate-200/60">
                        <span className="flex-shrink-0">Địa chỉ:</span>
                        <strong className="text-slate-900 text-right">{selectedOrder.diaChiGiaoHang || '—'}</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    <span>Thông tin đơn</span>
                  </h4>
                  <div className="space-y-1.5 text-slate-600">
                    <div className="flex justify-between">
                      <span>Mã đơn:</span>
                      <strong className="font-mono text-slate-900">{getOrderCode(selectedOrder)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Ngày đặt:</span>
                      <strong className="text-slate-900">
                        {selectedOrder.ngayDatIso
                          ? selectedOrder.ngayDatIso.replace('T', ' ').substring(0, 16)
                          : selectedOrder.ngayDat
                            ? String(selectedOrder.ngayDat).replace('T', ' ').substring(0, 16)
                            : '—'}
                      </strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Trạng thái:</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                        {ORDER_STATUS_LABELS[selectedOrder.trangThai] || selectedOrder.trangThai}
                      </span>
                    </div>
                    <div className="pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500 block">Ghi chú:</span>
                      <p className="text-slate-800 font-medium mt-0.5">
                        {selectedOrder.ghiChu || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-emerald-600" />
                    <span>Danh sách sản phẩm</span>
                  </h4>
                  <span className="text-slate-500">Tổng: <strong>{selectedOrder.tongSoSanPham || 0} SP</strong></span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 whitespace-nowrap">
                      <tr>
                        <th className="p-2.5">Sản phẩm</th>
                        <th className="p-2.5 text-center">Số lượng</th>
                        <th className="p-2.5 text-right">Đơn giá</th>
                        <th className="p-2.5 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedOrder.chiTietDonHangs || []).map((item, idx) => (
                        <tr key={item.id || idx}>
                          <td className="p-2.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.duongDanAnh || FALLBACK_IMG}
                                alt={item.tenSanPham}
                                className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-800 truncate" title={item.tenSanPham}>
                                  {item.tenSanPham}
                                </div>
                                <div className="text-[11px] text-slate-400">{item.donViTinh || 'Gói'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-2.5 text-center font-bold text-slate-800 whitespace-nowrap">{item.soLuong}</td>
                          <td className="p-2.5 text-right font-semibold text-slate-700 whitespace-nowrap">
                            {formatCurrency(item.donGia)}
                          </td>
                          <td className="p-2.5 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                            {formatCurrency(item.thanhTien)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3 text-emerald-950">
                <h4 className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b border-emerald-200/70 pb-2">
                  <CreditCard className="w-4 h-4 text-emerald-700" />
                  <span>Thanh toán</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Phương thức:</span>
                      <strong>{PAYMENT_METHOD_LABELS[selectedOrder.phuongThucThanhToan] || selectedOrder.phuongThucThanhToan}</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Trạng thái:</span>
                      <StatusBadge status={selectedOrder.trangThaiThanhToan} />
                    </div>
                    {selectedOrder.tenThuCungNhanNuoi && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Mua kèm thú cưng:</span>
                        <strong className="text-teal-800">Bé {selectedOrder.tenThuCungNhanNuoi}</strong>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Tiền hàng:</span>
                      <strong>{formatCurrency(selectedOrder.tongTien)}</strong>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-emerald-200">
                      <span>Tổng thanh toán:</span>
                      <span className="text-emerald-700 text-base">{formatCurrency(selectedOrder.tongTien)}</span>
                    </div>
                  </div>
                </div>

                {selectedOrder.anhMinhChungThanhToan && (
                  <div className="p-3 rounded-xl bg-white border border-emerald-200 flex items-center gap-3">
                    <a
                      href={selectedOrder.anhMinhChungThanhToan}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-shrink-0"
                      title="Nhấn để xem ảnh biên lai gốc"
                    >
                      <img
                        src={selectedOrder.anhMinhChungThanhToan}
                        alt="Biên lai chuyển khoản"
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 hover:opacity-90"
                      />
                    </a>
                    <div className="space-y-0.5">
                      <strong className="text-slate-800 block">Ảnh biên lai chuyển khoản của khách</strong>
                      <a
                        href={selectedOrder.anhMinhChungThanhToan}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-700 font-semibold hover:underline"
                      >
                        Mở ảnh kích thước đầy đủ
                      </a>
                    </div>
                  </div>
                )}

                {selectedOrder.anhMinhChungGiaoHang && (
                  <div className="p-3 rounded-xl bg-white border border-teal-200 flex items-center gap-3">
                    <a
                      href={selectedOrder.anhMinhChungGiaoHang}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-shrink-0"
                      title="Nhấn để xem ảnh minh chứng giao hàng gốc"
                    >
                      <img
                        src={selectedOrder.anhMinhChungGiaoHang}
                        alt="Ảnh minh chứng giao hàng"
                        className="w-20 h-16 rounded-lg object-cover border border-slate-200 hover:opacity-90"
                      />
                    </a>
                    <div className="space-y-0.5">
                      <strong className="text-slate-800 block">
                        {isBundleOrder(selectedOrder)
                          ? 'Ảnh minh chứng bàn giao sản phẩm (cùng thú cưng)'
                          : 'Ảnh minh chứng giao hàng'}
                      </strong>
                      <a
                        href={selectedOrder.anhMinhChungGiaoHang}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-700 font-semibold hover:underline"
                      >
                        Mở ảnh kích thước đầy đủ
                      </a>
                    </div>
                  </div>
                )}
                {isManager && isBundleOrder(selectedOrder) && selectedOrder.hoSoNhanNuoiId && (
                  <div className="p-3 rounded-xl bg-teal-50/80 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-teal-900">
                      <HeartHandshake className="w-4 h-4 text-teal-700 flex-shrink-0" />
                      <div>
                        <strong className="block">
                          Phiếu bàn giao thú cưng đi kèm{selectedOrder.tenThuCungNhanNuoi ? ` (Bé ${selectedOrder.tenThuCungNhanNuoi})` : ''}
                        </strong>
                        <span className="text-[11px] text-teal-700">
                          Trạng thái bàn giao thú cưng:{' '}
                          <strong>
                            {selectedOrder.trangThaiHoSoNhanNuoi === 'DA_HUY' || selectedOrder.trangThaiBanGiaoThuCung === 'DA_HUY'
                              ? 'Đơn nhận nuôi đã hủy'
                              : selectedOrder.trangThaiBanGiaoThuCung === 'DA_BAN_GIAO'
                                ? 'Đã bàn giao thú cưng'
                                : 'Chờ bàn giao thú cưng'}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDetailModalOpen(false);
                        navigate(`/admin/handovers?hoSoId=${selectedOrder.hoSoNhanNuoiId}`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-1 transition flex-shrink-0 self-start sm:self-center"
                    >
                      <span>
                        {selectedOrder.trangThaiBanGiaoThuCung === 'DA_BAN_GIAO'
                          ? 'Xem bàn giao thú cưng'
                          : 'Chuyển sang Bàn giao thú cưng'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div>
                  {selectedOrder.trangThai !== 'DA_HUY' && selectedOrder.trangThaiThanhToan !== 'DA_HOAN_TIEN' && (
                    <button
                      type="button"
                      onClick={() =>
                        handlePaymentChange(
                          selectedOrder.id,
                          selectedOrder.trangThaiThanhToan === 'DA_THANH_TOAN' ? 'CHUA_THANH_TOAN' : 'DA_THANH_TOAN'
                        )
                      }
                      className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold transition"
                    >
                      {selectedOrder.trangThaiThanhToan === 'DA_THANH_TOAN'
                        ? 'Đánh dấu Chưa thanh toán'
                        : 'Xác nhận Đã thanh toán'}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-semibold"
                >
                  Đóng
                </button>
              </div>
            </div>
          </Modal>
        );
      })()}

{
  deliveryProofOrder && (
    <Modal
      isOpen={Boolean(deliveryProofOrder)}
      onClose={() => {
        if (!updatingStatus) {
          setDeliveryProofOrder(null);
          setDeliveryProofPhoto('');
        }
      }}
      title={`Xác nhận đã giao: ${getOrderCode(deliveryProofOrder)}`}
      size="md"
    >
      <form onSubmit={handleConfirmDeliveryWithProof} className="space-y-4 text-xs">
        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 space-y-1">
          <p>
            Khách hàng: <strong>{deliveryProofOrder.khachHang || deliveryProofOrder.tenNguoiDung || 'Khách hàng'}</strong>
          </p>
          <p>
            Tổng thanh toán: <strong className="text-emerald-700">{formatCurrency(deliveryProofOrder.tongTien)}</strong>
          </p>
          {isBundleOrder(deliveryProofOrder) && deliveryProofOrder.tenThuCungNhanNuoi && (
            <p>
              Đơn mua kèm thú cưng: <strong className="text-teal-800">Bé {deliveryProofOrder.tenThuCungNhanNuoi}</strong>
            </p>
          )}
        </div>

        <ImageUpload
          label="Ảnh minh chứng giao hàng"
          required
          value={deliveryProofPhoto}
          onChange={setDeliveryProofPhoto}
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={updatingStatus}
            onClick={() => {
              setDeliveryProofOrder(null);
              setDeliveryProofPhoto('');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={updatingStatus || !deliveryProofPhoto}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
          >
            {updatingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{updatingStatus ? 'Đang xử lý...' : 'Xác nhận đã giao'}</span>
          </button>
        </div>
      </form>
    </Modal>
  )
}

      {isManager && nextHandoverPrompt && (
        <Modal
          isOpen={Boolean(nextHandoverPrompt)}
          onClose={() => setNextHandoverPrompt(null)}
          title="Chuyển sang xác nhận Bàn giao Thú cưng"
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-extrabold text-sm text-emerald-900">
                  Đã xác nhận giao đơn hàng {getOrderCode(nextHandoverPrompt)}!
                </h4>
                <p className="text-emerald-800">
                  Đơn hàng này đi kèm nhận nuôi{' '}
                  <strong>{nextHandoverPrompt.tenThuCungNhanNuoi ? `bé ${nextHandoverPrompt.tenThuCungNhanNuoi}` : 'thú cưng'}</strong>{' '}
                  nhưng phiếu bàn giao thú cưng vẫn chưa được xác nhận. Bạn có muốn chuyển sang trang Bàn Giao Thú Cưng để xác nhận ngay không?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setNextHandoverPrompt(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={() => {
                  const hoSoId = nextHandoverPrompt.hoSoNhanNuoiId;
                  setNextHandoverPrompt(null);
                  navigate(`/admin/handovers?hoSoId=${hoSoId}`);
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs transition"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>Chuyển sang Bàn giao Thú cưng</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal
        isOpen={Boolean(pendingStatusAction)}
        onClose={() => setPendingStatusAction(null)}
        onConfirm={() =>
          pendingStatusAction &&
          executeStatusChange(pendingStatusAction.order.id, pendingStatusAction.nextStatus)
        }
        title="Xác nhận hủy đơn hàng"
        message={`Bạn có chắc muốn hủy đơn hàng "${getOrderCode(pendingStatusAction?.order)}"?`}
        confirmText="Xác nhận hủy"
        isDanger
      />
    </div>
  );
}
