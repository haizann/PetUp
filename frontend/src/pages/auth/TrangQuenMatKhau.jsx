import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PawPrint,
  ArrowLeft,
  KeyRound,
  Mail,
  Lock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useToast } from '../../contexts/ThongBaoContext';
import ThongBaoNoiTuyen from '../../components/common/ThongBaoNoiTuyen';

export default function TrangQuenMatKhau() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1); // 1: request OTP, 2: verify & reset, 3: done
  const [identifier, setIdentifier] = useState('');
  const [maXacNhan, setMaXacNhan] = useState('');
  const [matKhauMoi, setMatKhauMoi] = useState('');
  const [xacNhanMatKhauMoi, setXacNhanMatKhauMoi] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Vui lòng nhập tên đăng nhập hoặc email đã đăng ký.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.forgotPassword(identifier.trim());
      if (res.success) {
        setInfoMessage(res.message);
        setStep(2);
        setResendCooldown(60);
        showToast('Đã gửi mã xác nhận về email của bạn', 'success');
      } else {
        const msg = res.message || 'Không thể gửi mã xác nhận về email.';
        setError(msg);
        showToast(msg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Lỗi kết nối máy chủ.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || resending || !identifier.trim()) return;
    setError('');
    setResending(true);
    try {
      const res = await apiClient.forgotPassword(identifier.trim());
      if (res.success) {
        setInfoMessage(res.message);
        setResendCooldown(60);
        showToast('Đã gửi lại mã xác nhận về email', 'success');
      } else {
        const msg = res.message || 'Không thể gửi lại mã xác nhận.';
        setError(msg);
        showToast(msg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Lỗi kết nối máy chủ.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (!maXacNhan.trim()) {
      setError('Vui lòng nhập mã xác nhận 6 chữ số.');
      return;
    }
    if (!matKhauMoi || matKhauMoi.length < 6) {
      setError('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }
    if (matKhauMoi !== xacNhanMatKhauMoi) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.resetPassword({
        identifier: identifier.trim(),
        maXacNhan: maXacNhan.trim(),
        matKhauMoi,
        xacNhanMatKhauMoi
      });
      if (res.success) {
        setMatKhauMoi('');
        setXacNhanMatKhauMoi('');
        setStep(3);
        showToast('Đặt lại mật khẩu thành công!', 'success');
      } else {
        const msg = res.message || 'Không thể đặt lại mật khẩu. Vui lòng kiểm tra lại mã xác nhận.';
        setError(msg);
        showToast(msg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Lỗi kết nối máy chủ.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shelter-page min-h-screen bg-[#f4f9fb] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg mx-auto w-full mb-4">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#082b49] hover:text-[#3eb5a7] transition-colors py-1.5 px-2 rounded-md"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại đăng nhập
        </button>
      </div>

      <div className="max-w-lg w-full mx-auto bg-white rounded-2xl shadow-[0_14px_38px_rgba(8,43,73,0.08)] border border-[#e5eef2] p-6 sm:p-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 bg-[#53c9bb] rounded-xl flex items-center justify-center text-white shadow-[0_6px_14px_rgba(83,201,187,0.28)]">
            <PawPrint size={22} />
          </div>
          <div>
            <span className="text-xl font-black text-slate-900 tracking-tight">
              Pet<span className="text-emerald-600">Up</span>
            </span>
            <span className="block text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">
              Khôi phục mật khẩu
            </span>
          </div>
        </div>

        {step === 3 ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Đặt lại mật khẩu thành công!</h1>
            <p className="text-sm text-slate-600">
              Mật khẩu mới của bạn đã được cập nhật an toàn. Vui lòng đăng nhập lại bằng mật khẩu mới.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition"
            >
              Đăng nhập ngay
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full mb-3">
                <KeyRound className="w-3.5 h-3.5" />
                Bước {step} / 2
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {step === 1 ? 'Quên mật khẩu?' : 'Nhập mã xác nhận & Mật khẩu mới'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {step === 1
                  ? 'Nhập tên đăng nhập hoặc email đã đăng ký với PetUp để yêu cầu khôi phục mật khẩu.'
                  : 'Nhập mã xác nhận đã được cấp và thiết lập mật khẩu mới cho tài khoản của bạn.'}
              </p>
            </div>

            {infoMessage && step === 2 && (
              <ThongBaoNoiTuyen type="success" message={infoMessage} className="mb-4" />
            )}

            {error && (
              <ThongBaoNoiTuyen type="error" message={error} className="mb-4" />
            )}

            {step === 1 ? (
              <form onSubmit={handleRequestCode} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Tên đăng nhập hoặc Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => { setIdentifier(e.target.value); setError(''); }}
                      placeholder="Nhập tên đăng nhập hoặc email"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang xử lý...</> : 'Gửi yêu cầu khôi phục'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-semibold text-slate-800">
                      Mã xác nhận (6 chữ số) <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={resendCooldown > 0 || resending}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 disabled:text-slate-400 transition"
                    >
                      {resending
                        ? 'Đang gửi lại...'
                        : resendCooldown > 0
                          ? `Gửi lại mã (${resendCooldown}s)`
                          : 'Gửi lại mã'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={maXacNhan}
                    onChange={(e) => { setMaXacNhan(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                    placeholder="Nhập mã xác nhận 6 chữ số từ email"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm tracking-widest font-mono focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Mật khẩu mới <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={matKhauMoi}
                      onChange={(e) => { setMatKhauMoi(e.target.value); setError(''); }}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Xác nhận mật khẩu mới <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={xacNhanMatKhauMoi}
                      onChange={(e) => { setXacNhanMatKhauMoi(e.target.value); setError(''); }}
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                    />
                  </div>
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => { setStep(1); setError(''); }}
                    className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition"
                  >
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...</> : 'Xác nhận đặt lại mật khẩu'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
