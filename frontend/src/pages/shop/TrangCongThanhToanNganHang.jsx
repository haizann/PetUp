import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Landmark,
  CreditCard,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Clock,
  Sparkles,
  Loader2,
  Eye,
  PawPrint,
  ShoppingBag
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';

function formatCardNumberDisplay(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 19);
  if (!digits) return '•••• •••• •••• ••••';
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export default function TrangCongThanhToanNganHang({ currentUser, onRefreshCart, showToast }) {
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const pendingPayment = location.state?.pendingPayment || null;
  const isDeferredCreation = !orderId && Boolean(pendingPayment?.orderPayload);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [loadError, setLoadError] = useState('');

  // 1: Nhập thông tin thẻ NCB | 2: Nhập OTP | 3: Kết quả thành công
  const [step, setStep] = useState(1);
  const [soThe, setSoThe] = useState('');
  const [tenChuThe, setTenChuThe] = useState('');
  const [ngayPhatHanh, setNgayPhatHanh] = useState('');
  const [maOtp, setMaOtp] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Đồng hồ đếm ngược 15 phút như cổng VNPay Sandbox
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
      return;
    }

    // Chế độ thanh toán trước khi tạo đơn: chưa gọi API tạo đơn cho đến khi xác thực OTP thành công
    if (!orderId) {
      setLoading(false);
      if (!pendingPayment?.orderPayload) {
        setLoadError('Phiên thanh toán đã hết hạn hoặc chưa có thông tin đơn hàng cần thanh toán.');
      } else {
        setLoadError('');
      }
      return;
    }

    let mounted = true;
    const loadOrder = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await apiClient.getOrderById(orderId);
        if (!mounted) return;
        if (res.success && res.data) {
          setOrder(res.data);
          if (res.data.trangThaiThanhToan === 'DA_THANH_TOAN') {
            setStep(3);
          }
        } else {
          setLoadError(res.message || 'Không tìm thấy thông tin đơn hàng cần thanh toán.');
        }
      } catch (err) {
        if (mounted) setLoadError(err.message || 'Lỗi tải thông tin đơn hàng.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadOrder();
    return () => { mounted = false; };
  }, [orderId, pendingPayment, currentUser, navigate]);

  useEffect(() => {
    if (step === 3) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStep1Continue = (e) => {
    e.preventDefault();
    setFormError('');
    const cleanCard = soThe.replace(/[\s-]/g, '').trim();
    const cleanHolder = tenChuThe.trim().replace(/\s+/g, ' ').toUpperCase();
    const cleanDate = ngayPhatHanh.trim();

    if (!cleanCard) {
      setFormError('Vui lòng nhập số thẻ NCB.');
      return;
    }
    if (!/^970419\d{10,13}$/.test(cleanCard)) {
      setFormError('Số thẻ NCB không hợp lệ. Vui lòng kiểm tra lại số thẻ.');
      return;
    }
    if (cleanHolder.length < 2) {
      setFormError('Vui lòng nhập tên chủ thẻ không dấu in trên thẻ.');
      return;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cleanDate)) {
      setFormError('Ngày phát hành không đúng định dạng MM/YY.');
      return;
    }

    setStep(2);
  };

  const handleConfirmOtpPayment = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!/^\d{6}$/.test(maOtp.trim())) {
      setFormError('Vui lòng nhập mã xác thực OTP gồm 6 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      const ncbPayload = {
        soThe: soThe.replace(/[\s-]/g, '').trim(),
        tenChuThe: tenChuThe.trim().toUpperCase(),
        ngayPhatHanh: ngayPhatHanh.trim(),
        maOtp: maOtp.trim()
      };

      let res;
      if (isDeferredCreation && !order) {
        // Chỉ tạo đơn hàng sau khi khách hoàn tất xác thực thanh toán NCB
        if (pendingPayment.kind === 'BUNDLE') {
          res = await apiClient.createBundleOrder({
            ...pendingPayment.orderPayload,
            phuongThucThanhToan: 'VN_PAY',
            ncbPayment: ncbPayload
          });
        } else {
          res = await apiClient.createOrder({
            ...pendingPayment.orderPayload,
            phuongThucThanhToan: 'VN_PAY',
            ncbPayment: ncbPayload
          });
        }
      } else {
        res = await apiClient.payOrderWithNcb(order.id, ncbPayload);
      }

      if (res.success && res.data) {
        if (onRefreshCart) {
          await onRefreshCart();
        }
        setOrder(res.data);
        setStep(3);
        showToast?.('Thanh toán ngân hàng NCB thành công và đã tạo đơn hàng!', 'success');
      } else {
        setFormError(res.message || 'Xác thực giao dịch NCB thất bại.');
        showToast?.(res.message || 'Thanh toán thất bại', 'error');
      }
    } catch (err) {
      setFormError(err.message || 'Lỗi kết nối cổng thanh toán.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium">Đang kết nối cổng thanh toán Ngân hàng NCB...</p>
      </div>
    );
  }

  const activeSummary = order || pendingPayment?.preview || null;

  if (loadError || !activeSummary) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-lg font-extrabold text-slate-900">Không thể mở cổng thanh toán</h2>
          <p className="text-xs text-slate-600">{loadError || 'Không tìm thấy thông tin thanh toán.'}</p>
          <button
            type="button"
            onClick={() => navigate(orderId ? '/tai-khoan/don-hang' : '/gio-hang')}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            {orderId ? 'Về danh sách đơn hàng' : 'Quay lại giỏ hàng'}
          </button>
        </div>
      </div>
    );
  }

  const shortOrderCode = order?.id
    ? `DH-${String(order.id).replace(/-/g, '').substring(0, 6).toUpperCase()}`
    : 'Chờ thanh toán';
  const isCancelled = order?.trangThai === 'DA_HUY';
  const totalAmount = Number(activeSummary.tongTien || 0);
  const totalProductCount = activeSummary.tongSoSanPham || (order?.chiTietDonHangs || []).length || 1;
  const deliveryMethod = activeSummary.phuongThucNhan;
  const linkedPetName = activeSummary.tenThuCungNhanNuoi || '';

  const handleCancelAndBack = () => {
    if (order?.id) {
      navigate(`/tai-khoan/don-hang/${order.id}`);
      return;
    }
    const backPath = pendingPayment?.preview?.returnPath || '/thanh-toan';
    const backState = pendingPayment?.preview?.returnState || undefined;
    navigate(backPath, backState ? { state: backState } : undefined);
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* TOP BAR GIỐNG CỔNG VNPAY / NCB */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-700 to-sky-600 text-white font-black text-sm tracking-tight flex items-center gap-1.5">
              <Landmark className="w-4 h-4" />
              <span>NCB</span>
            </div>
            <div className="text-xs">
              <div className="font-extrabold text-slate-900">Cổng Thanh Toán Thẻ Nội Địa NCB</div>
              <div className="text-slate-500 text-[11px]">Ngân hàng Quốc Dân (NCB)</div>
            </div>
          </div>

          {step !== 3 && (
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Giao dịch hết hạn sau:</span>
              <span className="font-mono text-sm">{formatTimer(secondsLeft)}</span>
            </div>
          )}
        </div>

        {isCancelled ? (
          <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-4">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h2 className="text-xl font-extrabold text-slate-900">Đơn hàng {shortOrderCode} đã bị hủy</h2>
            <p className="text-xs text-slate-600">Không thể tiến hành thanh toán cho đơn hàng đã hủy.</p>
            <button
              type="button"
              onClick={() => navigate('/tai-khoan/don-hang')}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Về Đơn hàng của tôi
            </button>
          </div>
        ) : step === 3 ? (
          /* BƯỚC 3: THANH TOÁN THÀNH CÔNG */
          <div className="bg-white rounded-3xl border border-emerald-200 p-6 sm:p-10 shadow-sm space-y-6 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md shadow-emerald-100">
              <CheckCircle2 className="w-11 h-11" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Thanh toán thành công!
              </h1>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Đơn hàng <strong>{shortOrderCode}</strong> đã được thanh toán thành công qua Ngân hàng NCB.
              </p>
            </div>

            <div className="max-w-lg mx-auto bg-slate-50 rounded-2xl border border-slate-200 p-5 text-left text-xs space-y-2.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã đơn hàng:</span>
                <strong className="font-mono text-slate-900">{shortOrderCode}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ngân hàng:</span>
                <strong className="text-slate-900">Ngân hàng Quốc Dân (NCB)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Hình thức nhận hàng:</span>
                <strong className="text-teal-700">
                  {order.phuongThucNhan === 'NHAN_TAI_CUA_HANG'
                    ? `Nhận tại cửa hàng${order.tenThuCungNhanNuoi ? ` cùng bé ${order.tenThuCungNhanNuoi}` : ''}`
                    : 'Giao hàng tận nơi'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Trạng thái thanh toán:</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                  Đã thanh toán
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <strong className="text-slate-800">Số tiền đã thanh toán:</strong>
                <strong className="text-emerald-700 text-base font-extrabold">
                  {Number(order.tongTien || 0).toLocaleString('vi-VN')} ₫
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(`/tai-khoan/don-hang/${order.id}`)}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
              >
                <Eye className="w-4 h-4" />
                <span>Xem chi tiết đơn hàng</span>
              </button>
              {order.hoSoNhanNuoiId ? (
                <button
                  type="button"
                  onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${order.hoSoNhanNuoiId}`)}
                  className="px-6 py-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold inline-flex items-center gap-2 transition"
                >
                  <PawPrint className="w-4 h-4" />
                  <span>Về đơn nhận nuôi</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/cua-hang')}
                  className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-2 transition"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Tiếp tục mua sắm</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          /* BƯỚC 1 & 2: GIAO DIỆN THANH TOÁN THẺ NCB */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* CỘT TRÁI: THÔNG TIN ĐƠN HÀNG */}
            <aside className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
              <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                Thông tin đơn hàng
              </h2>

              <div className="space-y-2.5">
                <div>
                  <span className="text-slate-400 block text-[11px]">Đơn vị thụ hưởng</span>
                  <strong className="text-slate-900 text-sm">PETUP ĐÀ NẴNG</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Mã đơn hàng</span>
                  <strong className="font-mono text-slate-900 text-sm">
                    {order?.id ? shortOrderCode : 'Sẽ cấp sau khi thanh toán'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Hình thức nhận hàng</span>
                  <strong className="text-teal-700">
                    {deliveryMethod === 'NHAN_TAI_CUA_HANG'
                      ? `Nhận tại cửa hàng${linkedPetName ? ` cùng bé ${linkedPetName}` : ''}`
                      : 'Giao hàng tận nơi'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Số lượng sản phẩm</span>
                  <strong className="text-slate-800">{totalProductCount} sản phẩm</strong>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-1">
                <span className="text-blue-700 font-semibold block text-[11px]">Số tiền thanh toán</span>
                <div className="text-2xl font-black text-blue-900">
                  {totalAmount.toLocaleString('vi-VN')} ₫
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Thông tin thẻ của bạn được mã hóa an toàn và xác thực qua mã OTP của ngân hàng NCB.</span>
              </div>

              <button
                type="button"
                onClick={handleCancelAndBack}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{order?.id ? 'Hủy & Quay lại chi tiết đơn hàng' : 'Hủy thanh toán & Quay lại'}</span>
              </button>
            </aside>

            {/* CỘT PHẢI: FORM THẺ NCB & OTP */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
              {/* Hình thẻ ATM NCB trực quan */}
              <div className="rounded-2xl bg-gradient-to-br from-blue-900 via-blue-700 to-sky-500 p-5 text-white shadow-lg relative overflow-hidden">
                <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/10" />
                <div className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-sky-300/15" />
                <div className="relative z-10 flex items-center justify-between mb-6">
                  <div className="font-black text-lg tracking-wider">NCB</div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                    NAPAS • Nội địa
                  </span>
                </div>
                <div className="relative z-10 font-mono text-base sm:text-lg tracking-widest font-bold mb-5">
                  {formatCardNumberDisplay(soThe)}
                </div>
                <div className="relative z-10 flex items-end justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-blue-200 block uppercase">Chủ thẻ</span>
                    <strong className="uppercase tracking-wide">
                      {tenChuThe.trim() || 'CHỦ THẺ'}
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-blue-200 block uppercase">Ngày phát hành</span>
                    <strong className="font-mono">{ngayPhatHanh.trim() || 'MM/YY'}</strong>
                  </div>
                </div>
              </div>

              {formError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {step === 1 ? (
                <form onSubmit={handleStep1Continue} className="space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-slate-900">
                      Bước 1: Nhập thông tin thẻ NCB
                    </h3>
                    <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                      1 / 2
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Số thẻ *</label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={soThe}
                        onChange={(e) => { setSoThe(e.target.value); setFormError(''); }}
                        placeholder="Nhập số thẻ nội địa NCB"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Tên chủ thẻ (không dấu) *</label>
                      <input
                        type="text"
                        value={tenChuThe}
                        onChange={(e) => { setTenChuThe(e.target.value.toUpperCase()); setFormError(''); }}
                        placeholder="Nhập tên in trên thẻ"
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 uppercase text-sm focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Ngày phát hành *</label>
                      <input
                        type="text"
                        value={ngayPhatHanh}
                        onChange={(e) => { setNgayPhatHanh(e.target.value); setFormError(''); }}
                        placeholder="MM/YY"
                        maxLength={5}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition"
                  >
                    Tiếp tục xác thực OTP
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmOtpPayment} className="space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-slate-900">
                      Bước 2: Xác thực OTP ngân hàng NCB
                    </h3>
                    <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                      2 / 2
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                    Mã OTP xác thực giao dịch cho thẻ <strong>NCB •••• {soThe.replace(/\D/g, '').slice(-4) || '••••'}</strong> đã được gửi tới số điện thoại đăng ký thẻ của bạn.
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Mã xác thực OTP *</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={maOtp}
                        onChange={(e) => { setMaOtp(e.target.value); setFormError(''); }}
                        placeholder="Nhập mã OTP gồm 6 chữ số"
                        maxLength={6}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 font-mono text-base tracking-[0.35em] focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => { setStep(1); setFormError(''); }}
                      className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                    >
                      Quay lại
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition disabled:opacity-70"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang xử lý giao dịch NCB...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Xác nhận thanh toán ({totalAmount.toLocaleString('vi-VN')} ₫)</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
