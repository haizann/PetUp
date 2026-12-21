import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Truck,
  CreditCard,
  CheckCircle2,
  User,
  ShoppingBag,
  Eye,
  Loader2,
  Landmark
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import BankPaymentPanel from '../../components/common/KhungThanhToanNganHang';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=400&q=80';

function getPrimaryImg(duongDanAnh) {
  if (!duongDanAnh) return FALLBACK_IMAGE;
  return String(duongDanAnh).split(',')[0].trim() || FALLBACK_IMAGE;
}

const PAYMENT_METHODS = [
  {
    value: 'VN_PAY',
    title: 'Thanh toán qua ngân hàng NCB',
    desc: 'Thanh toán trực tuyến an toàn bằng thẻ nội địa NCB'
  },
  {
    value: 'TIEN_MAT',
    title: 'Tiền mặt khi nhận hàng (COD)',
    desc: 'Thanh toán trực tiếp bằng tiền mặt cho nhân viên giao hàng'
  }
];

export default function TrangThanhToan({
  cart,
  currentUser,
  onOrderCreated,
  onRefreshCart,
  showToast
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const selectedCartItemIds = location.state?.selectedCartItemIds || null;
  const buyNowItem = location.state?.buyNowItem || null;
  const isBuyNowMode = Boolean(buyNowItem && buyNowItem.sanPhamId);

  // Thông tin người nhận & giao hàng (mua riêng lẻ luôn mặc định GIAO_HANG_TAN_NOI, hoSoNhanNuoiId = null)
  const [fullName, setFullName] = useState(currentUser?.hoTen || '');
  const [phone, setPhone] = useState(currentUser?.soDienThoai || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [diaChiGiaoHang, setDiaChiGiaoHang] = useState(currentUser?.diaChi || '');
  const [phuongThucThanhToan, setPhuongThucThanhToan] = useState('VN_PAY');
  const [ghiChu, setGhiChu] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const checkoutItems = useMemo(() => {
    if (isBuyNowMode) {
      return [buyNowItem];
    }
    const allItems = cart?.chiTietGioHangs || [];
    if (Array.isArray(selectedCartItemIds) && selectedCartItemIds.length > 0) {
      return allItems.filter(it => selectedCartItemIds.includes(it.id));
    }
    return allItems;
  }, [cart, selectedCartItemIds, isBuyNowMode, buyNowItem]);

  const summary = useMemo(() => {
    let originalTotal = 0;
    let finalTotal = 0;
    let totalQty = 0;

    for (const it of checkoutItems) {
      const qty = Number(it.soLuong) || 0;
      const base = Number(it.giaBan) || 0;
      const pct = Number(it.phanTramGiam) || 0;
      const unitFinal =
        it.giaSauGiam !== undefined && it.giaSauGiam !== null
          ? Number(it.giaSauGiam)
          : Math.round(base - (base * pct) / 100);

      originalTotal += base * qty;
      finalTotal += unitFinal * qty;
      totalQty += qty;
    }

    return {
      totalQty,
      originalTotal,
      discountTotal: Math.max(0, originalTotal - finalTotal),
      shippingFee: 0,
      finalTotal
    };
  }, [checkoutItems]);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (checkoutItems.length === 0) {
      showToast?.('Không có sản phẩm nào để đặt hàng!', 'warning');
      return;
    }
    if (!fullName.trim() || !phone.trim()) {
      showToast?.('Vui lòng nhập đầy đủ Họ tên và Số điện thoại liên hệ!', 'warning');
      return;
    }
    const phoneErr = validatePhone(phone, { required: true });
    if (phoneErr) {
      showToast?.(phoneErr, 'warning');
      return;
    }
    const emailErr = validateEmail(email, { required: false });
    if (emailErr) {
      showToast?.(emailErr, 'warning');
      return;
    }
    if (!diaChiGiaoHang.trim()) {
      showToast?.('Vui lòng nhập địa chỉ nhận hàng cho đơn giao tận nơi!', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const customerNote = `Người nhận: ${fullName.trim()} - SĐT: ${phone.trim()}${ghiChu.trim() ? ` | Ghi chú: ${ghiChu.trim()}` : ''
        }`;

      const payload = {
        phuongThucThanhToan,
        phuongThucNhan: 'GIAO_HANG_TAN_NOI',
        hoSoNhanNuoiId: null,
        diaChiGiaoHang: diaChiGiaoHang.trim(),
        ghiChu: customerNote,
        ...(isBuyNowMode
          ? {
            items: [
              {
                sanPhamId: buyNowItem.sanPhamId,
                soLuong: Number(buyNowItem.soLuong) || 1
              }
            ]
          }
          : {
            chiTietGioHangIds: checkoutItems.map(it => it.id)
          })
      };

      // Thanh toán qua ngân hàng NCB: CHƯA tạo đơn hàng cho tới khi khách xác thực thanh toán thành công
      if (phuongThucThanhToan === 'VN_PAY') {
        showToast?.('Đang chuyển sang cổng thanh toán ngân hàng NCB...', 'info');
        navigate('/thanh-toan/ngan-hang', {
          state: {
            pendingPayment: {
              kind: 'STANDARD',
              orderPayload: payload,
              preview: {
                tongTien: summary.finalTotal,
                tongSoSanPham: summary.totalQty,
                phuongThucNhan: 'GIAO_HANG_TAN_NOI',
                isBuyNowMode,
                returnPath: isBuyNowMode ? `/san-pham/${buyNowItem.sanPhamId}` : '/thanh-toan',
                returnState: location.state || null
              }
            }
          }
        });
        return;
      }

      const res = await apiClient.createOrder(payload);
      if (res.success && res.data) {
        if (onOrderCreated) {
          await onOrderCreated();
        }
        if (onRefreshCart) {
          await onRefreshCart();
        }
        setCreatedOrder(res.data);
        showToast?.('Đặt hàng thành công!', 'success');
      } else {
        showToast?.(res.message || 'Không thể tạo đơn hàng. Vui lòng kiểm tra lại tồn kho!', 'error');
      }
    } catch (err) {
      showToast?.('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    const shortOrderCode = `DH-${String(createdOrder.id).replace(/-/g, '').substring(0, 6).toUpperCase()}`;
    return (
      <div className="min-h-[80vh] bg-slate-50/80 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-emerald-200 p-6 sm:p-8 shadow-sm space-y-6 text-xs">
          <div className="text-center space-y-2 border-b border-slate-100 pb-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Đặt hàng thành công
            </h1>
            <p className="text-slate-500 max-w-md mx-auto">
              Cảm ơn bạn đã mua sắm tại PetUp. Đơn hàng của bạn đang chờ xác nhận.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã đơn hàng:</span>
                <strong className="font-mono text-slate-900 text-sm">{shortOrderCode}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ngày đặt:</span>
                <strong className="text-slate-800">
                  {createdOrder.ngayDat ? createdOrder.ngayDat.replace('T', ' ').substring(0, 16) : 'Vừa xong'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Trạng thái:</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                  Chờ xác nhận
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Thanh toán:</span>
                <strong className="text-slate-800">
                  {PAYMENT_METHODS.find(pm => pm.value === createdOrder.phuongThucThanhToan)?.title || createdOrder.phuongThucThanhToan}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Hình thức nhận:</span>
                <strong className="text-indigo-700">Giao hàng tận nơi</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 flex-shrink-0">Địa chỉ:</span>
                <strong className="text-slate-800 text-right">{createdOrder.diaChiGiaoHang}</strong>
              </div>
            </div>
          </div>

          {['CHUYEN_KHOAN', 'VN_PAY'].includes(createdOrder.phuongThucThanhToan) && (
            <BankPaymentPanel
              order={createdOrder}
              onOrderUpdated={(updated) => setCreatedOrder(updated)}
              showToast={showToast}
            />
          )}

          <div className="space-y-2">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
              Danh sách sản phẩm trong đơn hàng
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {(createdOrder.chiTietDonHangs || []).map((item, i) => (
                <div key={item.id || i} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={getPrimaryImg(item.duongDanAnh)}
                      alt={item.tenSanPham}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{item.tenSanPham}</p>
                      <p className="text-slate-500">
                        SL: <strong>{item.soLuong}</strong> × {Number(item.donGia || 0).toLocaleString('vi-VN')} ₫
                      </p>
                    </div>
                  </div>
                  <strong className="text-emerald-700 text-sm font-extrabold">
                    {Number(item.thanhTien || 0).toLocaleString('vi-VN')} ₫
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-extrabold text-emerald-950">
            <span>Tổng thanh toán đơn hàng:</span>
            <span className="text-xl text-emerald-700">
              {Number(createdOrder.tongTien || 0).toLocaleString('vi-VN')} ₫
            </span>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/tai-khoan/don-hang/${createdOrder.id}`)}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition"
            >
              <Eye className="w-4 h-4" />
              <span>Xem chi tiết &amp; Theo dõi đơn hàng</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/cua-hang')}
              className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Tiếp tục mua sắm</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-slate-300" />
        <h2 className="text-lg font-extrabold text-slate-800">Chưa có sản phẩm nào để thanh toán</h2>
        <button
          type="button"
          onClick={() => navigate('/gio-hang')}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
        >
          Quay lại Giỏ hàng
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <button
            type="button"
            onClick={() => navigate(isBuyNowMode ? `/san-pham/${buyNowItem.sanPhamId}` : '/gio-hang')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isBuyNowMode ? 'Quay lại sản phẩm' : 'Quay lại Giỏ hàng'}</span>
          </button>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Thanh Toán &amp; Xác Nhận Đơn Hàng
          </h1>
        </div>

        <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* PHẦN A: THÔNG TIN NGƯỜI NHẬN */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <User className="w-5 h-5 text-emerald-600" />
                <span>Thông tin người nhận</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số điện thoại *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* PHẦN B: THÔNG TIN GIAO HÀNG */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Truck className="w-5 h-5 text-emerald-600" />
                <span>Thông tin giao hàng</span>
              </h2>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Địa chỉ nhận hàng *
                  </label>
                  <input
                    type="text"
                    required
                    value={diaChiGiaoHang}
                    onChange={(e) => setDiaChiGiaoHang(e.target.value)}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện, TP. Đà Nẵng..."
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ghi chú giao hàng</label>
                  <textarea
                    rows="2"
                    value={ghiChu}
                    onChange={(e) => setGhiChu(e.target.value)}
                    placeholder="Thời gian giao hàng hoặc lời nhắn cho người giao..."
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none text-sm"
                  />
                </div>
              </div>
            </div>

            {/* PHẦN C: PHƯƠNG THỨC THANH TOÁN */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-5 h-5 text-emerald-600" />
                <span>Phương thức thanh toán</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {PAYMENT_METHODS.map((pm) => (
                  <label
                    key={pm.value}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-start gap-2.5 ${phuongThucThanhToan === pm.value
                      ? 'border-emerald-600 bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <input
                      type="radio"
                      name="phuongThucThanhToan"
                      value={pm.value}
                      checked={phuongThucThanhToan === pm.value}
                      onChange={() => setPhuongThucThanhToan(pm.value)}
                      className="w-4 h-4 accent-emerald-600 mt-0.5"
                    />
                    <div>
                      <strong className="text-slate-900 block text-xs">{pm.title}</strong>
                      <span className="text-slate-500 text-[11px]">{pm.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* TÓM TẮT ĐƠN HÀNG */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4 lg:sticky lg:top-24 text-xs">
            <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              Đơn hàng của bạn
            </h2>

            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
              {checkoutItems.map((item) => {
                const base = Number(item.giaBan) || 0;
                const pct = Number(item.phanTramGiam) || 0;
                const unitFinal =
                  item.giaSauGiam !== undefined && item.giaSauGiam !== null
                    ? Number(item.giaSauGiam)
                    : Math.round(base - (base * pct) / 100);
                const lineTotal = unitFinal * (Number(item.soLuong) || 1);

                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={getPrimaryImg(item.duongDanAnh)}
                        alt={item.tenSanPham}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                      />
                      <div>
                        <p className="font-bold text-slate-800 line-clamp-1">{item.tenSanPham}</p>
                        <p className="text-slate-500">
                          SL: <strong>{item.soLuong}</strong> × {unitFinal.toLocaleString('vi-VN')} ₫
                          {pct > 0 && <span className="text-rose-600 ml-1">(-{pct}%)</span>}
                        </p>
                      </div>
                    </div>
                    <strong className="text-slate-900 font-bold">
                      {lineTotal.toLocaleString('vi-VN')} ₫
                    </strong>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 text-slate-600">
              <div className="flex justify-between">
                <span>Tổng tiền hàng ({summary.totalQty} SP):</span>
                <strong className="text-slate-800">{summary.originalTotal.toLocaleString('vi-VN')} ₫</strong>
              </div>
              {summary.discountTotal > 0 && (
                <div className="flex justify-between text-rose-600 font-semibold">
                  <span>Giảm giá sản phẩm:</span>
                  <span>-{summary.discountTotal.toLocaleString('vi-VN')} ₫</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Phí vận chuyển:</span>
                <strong className="text-emerald-700">Miễn phí</strong>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                <span>Tổng thanh toán:</span>
                <span className="text-xl text-emerald-700">
                  {summary.finalTotal.toLocaleString('vi-VN')} ₫
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : phuongThucThanhToan === 'VN_PAY' ? (
                <span>Tiếp tục thanh toán NCB ({summary.finalTotal.toLocaleString('vi-VN')} ₫)</span>
              ) : (
                <span>Đặt hàng ({summary.finalTotal.toLocaleString('vi-VN')} ₫)</span>
              )}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
