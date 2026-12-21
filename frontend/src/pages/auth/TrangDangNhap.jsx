import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PawPrint, Eye, EyeOff, Lock, User, ArrowLeft, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth, ADMIN_DEFAULT_ROUTES } from '../../contexts/XacThucContext';
import GoogleSignInButton from '../../components/common/GoogleSignInButton';
import ThongBaoNoiTuyen from '../../components/common/ThongBaoNoiTuyen';

export default function TrangDangNhap({ onLoginSuccess, onNavigateRegister, onBackHome, showToast }) {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateField = (field, value) => {
    if (field === 'identifier') {
      const trimmed = value.trim();
      if (!trimmed) return 'Vui lòng nhập tên đăng nhập hoặc email';
      if (trimmed.length < 3) return 'Tên đăng nhập hoặc email phải có ít nhất 3 ký tự';
    } else if (field === 'matKhau') {
      if (!value) return 'Vui lòng nhập mật khẩu';
      if (value.length < 6) return 'Mật khẩu phải chứa ít nhất 6 ký tự';
    }
    return '';
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const val = field === 'identifier' ? identifier : matKhau;
    setErrors((prev) => ({ ...prev, [field]: validateField(field, val) }));
  };

  const handleAuthComplete = (user) => {
    if (showToast) {
      showToast(`Đăng nhập thành công! Chào mừng ${user?.hoTen || user?.tenDangNhap || ''}`, 'success');
    }
    if (onLoginSuccess) {
      onLoginSuccess(user);
    } else {
      const target = ADMIN_DEFAULT_ROUTES[user?.vaiTro] || '/';
      navigate(target, { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setTouched({ identifier: true, matKhau: true });

    const errUser = validateField('identifier', identifier);
    const errPass = validateField('matKhau', matKhau);
    setErrors({ identifier: errUser, matKhau: errPass });
    if (errUser || errPass) return;

    setLoading(true);
    try {
      const res = await login(identifier.trim(), matKhau);
      if (res.success && res.data) {
        setMatKhau('');
        handleAuthComplete(res.data);
      } else {
        const msg = res.message || 'Tên đăng nhập/email hoặc mật khẩu không chính xác!';
        setLoginError(msg);
        if (showToast) showToast(msg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Không thể kết nối đến máy chủ.';
      setLoginError(msg);
      if (showToast) showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const goToRegister = () => {
    if (onNavigateRegister) onNavigateRegister();
    else navigate('/register');
  };

  const goHome = () => {
    if (onBackHome) onBackHome();
    else navigate('/');
  };

  return (
    <div className="auth-shelter-page min-h-screen bg-[#f4f9fb] flex flex-col justify-center py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto w-full mb-4">
        <button
          type="button"
          onClick={goHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#082b49] hover:text-[#3eb5a7] transition-colors py-1.5 px-2 rounded-md"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại trang chủ
        </button>
      </div>

      <div className="max-w-5xl w-full mx-auto bg-white rounded-2xl shadow-[0_14px_38px_rgba(8,43,73,0.08)] border border-[#e5eef2] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* CỘT TRÁI: FORM ĐĂNG NHẬP */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 bg-[#53c9bb] rounded-xl flex items-center justify-center text-white shadow-[0_6px_14px_rgba(83,201,187,0.28)]">
              <PawPrint size={24} strokeWidth={2} />
            </div>
            <div>
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                Pet<span className="text-emerald-600">Up</span>
              </span>
              <span className="block text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                Cứu trợ & Chăm sóc Thú cưng
              </span>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Đăng nhập tài khoản
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Đăng nhập bằng tài khoản PetUp hoặc Google để tiếp tục hành trình yêu thương thú cưng
            </p>
          </div>

          {loginError && (
            <ThongBaoNoiTuyen type="error" message={loginError} className="mb-5" />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="identifier" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Tên đăng nhập hoặc Email <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-5 h-5" />
                </div>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    const val = e.target.value;
                    setIdentifier(val);
                    setLoginError('');
                    if (touched.identifier) {
                      setErrors((prev) => ({ ...prev, identifier: validateField('identifier', val) }));
                    }
                  }}
                  onBlur={() => handleBlur('identifier')}
                  placeholder="Nhập tên đăng nhập hoặc địa chỉ email"
                  className={`block w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none ${
                    errors.identifier && touched.identifier
                      ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                  }`}
                />
              </div>
              {errors.identifier && touched.identifier && (
                <p className="mt-1.5 text-xs text-red-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.identifier}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="matKhau" className="block text-sm font-semibold text-slate-800">
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors"
                >
                  Quên mật khẩu?
                </button>
              </div>

              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  id="matKhau"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={matKhau}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMatKhau(val);
                    setLoginError('');
                    if (touched.matKhau) {
                      setErrors((prev) => ({ ...prev, matKhau: validateField('matKhau', val) }));
                    }
                  }}
                  onBlur={() => handleBlur('matKhau')}
                  placeholder="Nhập mật khẩu của bạn"
                  className={`block w-full pl-11 pr-11 py-3 rounded-xl border text-sm transition-all focus:outline-none ${
                    errors.matKhau && touched.matKhau
                      ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.matKhau && touched.matKhau && (
                <p className="mt-1.5 text-xs text-red-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.matKhau}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 font-bold text-sm shadow-lg shadow-emerald-600/30 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang xác thực...
                </>
              ) : (
                'Đăng nhập'
              )}
            </button>
          </form>

          {/* Divider + Google OAuth 2.0 */}
          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Hoặc đăng nhập với</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <GoogleSignInButton
            text="signin_with"
            disabled={loading}
            onSuccess={handleAuthComplete}
            onError={(msg) => {
              setLoginError(msg);
              if (showToast) showToast(msg, 'error');
            }}
          />

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">
              Chưa có tài khoản?{' '}
              <button
                type="button"
                onClick={goToRegister}
                className="font-bold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors ml-1"
              >
                Đăng ký ngay
              </button>
            </p>
          </div>
        </div>

        {/* CỘT PHẢI: ẢNH TOÀN KHUNG ANIMAL SHELTER */}
        <div
          className="hidden lg:flex lg:col-span-5 p-9 flex-col justify-between relative overflow-hidden text-white bg-cover bg-center"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1000&q=85)'
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,43,73,0.70) 0%, rgba(8,43,73,0.46) 45%, rgba(8,43,73,0.88) 100%)'
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7ee4d8]">
              <PawPrint size={15} /> PetUp Đà Nẵng
            </span>
          </div>

          <div className="relative z-10 space-y-4">
            <h3 className="text-2xl font-bold text-white leading-snug">
              Trao yêu thương,<br />nhận lại mái ấm trọn vẹn.
            </h3>
            <p className="text-sm text-white/80 leading-relaxed">
              Theo dõi hồ sơ nhận nuôi, quản lý lịch hẹn, đơn hàng gây quỹ và đồng hành cùng trung tâm cứu trợ PetUp mỗi ngày.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15">
              <div>
                <div className="text-lg font-bold text-[#7ee4d8]">100%</div>
                <div className="text-xs text-white/75">Minh bạch cứu trợ</div>
              </div>
              <div>
                <div className="text-lg font-bold text-[#7ee4d8]">24/7</div>
                <div className="text-xs text-white/75">Hỗ trợ nhận nuôi</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
