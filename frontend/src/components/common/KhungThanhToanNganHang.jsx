import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Landmark,
  CheckCircle2,
  Clock,
  CreditCard
} from 'lucide-react';

export default function KhungThanhToanNganHang({ order }) {
  const navigate = useNavigate();

  if (!order) return null;

  const isBankMethod = ['CHUYEN_KHOAN', 'VN_PAY'].includes(order.phuongThucThanhToan);
  if (!isBankMethod) return null;

  const amount = Number(order.tongTien ?? 0);
  const shortOrderCode = `DH-${String(order.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`;

  const isPaid = order.trangThaiThanhToan === 'DA_THANH_TOAN';
  const isCancelled = order.trangThai === 'DA_HUY';
  const isRefunded = order.trangThaiThanhToan === 'DA_HOAN_TIEN';

  if (isPaid) {
    return (
      <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3.5 text-xs">
        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div className="space-y-1 flex-1">
          <h4 className="text-sm font-extrabold text-emerald-900">
            Đã thanh toán thành công qua Ngân hàng NCB
          </h4>
          <p className="text-emerald-800">
            Số tiền: <strong>{amount.toLocaleString('vi-VN')} ₫</strong> • Mã đơn hàng:{' '}
            <strong className="font-mono">{shortOrderCode}</strong>
          </p>
          {order.thoiGianThanhToan && (
            <p className="text-emerald-700 text-[11px]">
              Thời gian thanh toán: {String(order.thoiGianThanhToan).replace('T', ' ').substring(0, 16)}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (isCancelled || isRefunded) {
    return null;
  }

  return (
    <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-r from-blue-50/80 via-white to-sky-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
          <CreditCard className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              Thanh toán qua Ngân hàng Quốc Dân (NCB)
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Clock className="w-3 h-3" />
              Chưa thanh toán
            </span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Số tiền cần thanh toán: <strong className="text-blue-700 text-sm">{amount.toLocaleString('vi-VN')} ₫</strong>. Nhập thông tin thẻ NCB và xác thực OTP để hoàn tất thanh toán ngay lập tức.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate(`/thanh-toan/ngan-hang/${order.id}`)}
        className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-sm transition flex-shrink-0"
      >
        <Landmark className="w-4 h-4" />
        <span>Thanh toán NCB ngay</span>
      </button>
    </div>
  );
}
