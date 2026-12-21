import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PawPrint,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  User,
  Mail,
  Phone,
  Lock,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { useAuth, ADMIN_DEFAULT_ROUTES } from '../../contexts/XacThucContext';
import GoogleSignInButton from '../../components/common/GoogleSignInButton';
import ThongBaoNoiTuyen from '../../components/common/ThongBaoNoiTuyen';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';

export default function TrangDangKy({ onRegisterSuccess, onNavigateLogin, onBackHome, showToast }) {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    hoTen: '',
    tenDangNhap: '',
    email: '',
    soDienThoai: '',
    matKhau: '',
    xacNhanMatKhau: '',
    agreeTerms: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitError, setSubmitError] = useState('');

  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: '', color: 'bg-slate-200', width: 'w-0' };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 8) score += 1;
    if (/[A-Za-z]/.test(pass) && /[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score: 1, label: 'Yếu (Nên kết hợp chữ & số)', color: 'bg-red-500', width: 'w-1/4' };
    if (score === 2) return { score: 2, label: 'Trung bình', color: 'bg-amber-500', width: 'w-2/4' };
    if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'bg-emerald-500', width: 'w-3/4' };
    return { score: 4, label: 'Rất mạnh', color: 'bg-emerald-600', width: 'w-full' };
  };

  const passwordStrength = getPasswordStrength(formData.matKhau);

  const validateField = (name, value, allValues = formData) => {
    switch (name) {
      case 'hoTen':
        if (!value.trim()) return 'Vui lòng nhập họ và tên';
        if (value.trim().length < 2) return 'Họ và tên phải có ít nhất 2 ký tự';
        return '';
      case 'tenDangNhap':
        if (!value.trim()) return 'Vui lòng nhập tên đăng nhập';
        if (value.trim().length < 3 || value.trim().length > 50) return 'Tên đăng nhập phải từ 3 đến 50 ký tự';
        if (!/^[a-zA-Z0-9._-]+$/.test(value.trim())) return 'Chỉ chứa chữ cái không dấu, số và ký tự . _ -';
        return '';
      case 'email':
        return validateEmail(value, { required: true });
      case 'soDienThoai':
        return validatePhone(value, { required: true });
      case 'matKhau':
        if (!value) return 'Vui lòng nhập mật khẩu';
        if (value.length < 6) return 'Mật khẩu phải có tối thiểu 6 ký tự';
        if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
          return 'Mật khẩu nên chứa cả chữ cái và số để tăng bảo mật';
        }
        return '';
      case 'xacNhanMatKhau':
        if (!value) return 'Vui lòng xác nhận lại mật khẩu';
        if (value !== allValues.matKhau) return 'Mật khẩu xác nhận không trùng khớp';
        return '';
      case 'agreeTerms':
        if (!value) return 'Bạn cần đồng ý với Điều khoản sử dụng và Chính sách bảo mật';
        return '';
      default:
        return '';
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, formData[field]) }));
  };

  const handleChange = (field, value) => {
    const updated = { ...formData, [field]: value };
    if (field === 'email' && !touched.tenDangNhap && !formData.tenDangNhap) {
      const suggested = value.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase();
      if (suggested.length >= 3) {
        updated.tenDangNhap = suggested;
      }
    }
    setFormData(updated);
    setSubmitError('');

    if (touched[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, value, updated) }));
    }
    if (field === 'matKhau' && touched.xacNhanMatKhau) {
      setErrors((prev) => ({
        ...prev,
        xacNhanMatKhau: validateField('xacNhanMatKhau', updated.xacNhanMatKhau, updated)
      }));
    }
  };

  const handleComplete = (user) => {
    if (showToast) {
      showToast(`Chào mừng ${user?.hoTen || user?.tenDangNhap || ''} đến với PetUp!`, 'success');
    }
    if (onRegisterSuccess) {
      onRegisterSuccess(user);
    } else {
      const target = ADMIN_DEFAULT_ROUTES[user?.vaiTro] || '/';
      navigate(target, { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const allTouched = {
      hoTen: true,
      tenDangNhap: true,
      email: true,
      soDienThoai: true,
      matKhau: true,
      xacNhanMatKhau: true,
      agreeTerms: true
    };
    setTouched(allTouched);

    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const err = validateField(key, formData[key], formData);
      if (err) newErrors[key] = err;
    });
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setSubmitError('Vui lòng kiểm tra và hoàn thiện các thông tin chưa hợp lệ bên dưới.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        hoTen: formData.hoTen.trim(),
        tenDangNhap: formData.tenDangNhap.trim().toLowerCase(),
        email: formData.email.trim().toLowerCase(),
        soDienThoai: formData.soDienThoai.trim(),
        matKhau: formData.matKhau,
        xacNhanMatKhau: formData.xacNhanMatKhau
      };

      const res = await register(payload);
      if (res.success && res.data) {
        setFormData((prev) => ({ ...prev, matKhau: '', xacNhanMatKhau: '' }));
        handleComplete(res.data);
      } else {
        if (res.fieldErrors) {
          setErrors((prev) => ({ ...prev, ...res.fieldErrors }));
        }
        const errorMsg = res.message || 'Đăng ký không thành công. Vui lòng thử lại!';
        setSubmitError(errorMsg);
        if (showToast) showToast(errorMsg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Không thể kết nối đến máy chủ.';
      setSubmitError(msg);
      if (showToast) showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const goToLogin = () => {
    if (onNavigateLogin) onNavigateLogin();
    else navigate('/login');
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
        {/* CỘT TRÁI: FORM ĐĂNG KÝ */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 bg-[#53c9bb] rounded-xl flex items-center justify-center text-white shadow-[0_6px_14px_rgba(83,201,187,0.28)]">
              <PawPrint size={24} strokeWidth={2} />
            </div>
            <div>
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                Pet<span className="text-emerald-600">Up</span>
              </span>
              <span className="block text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                Cộng đồng Yêu thương Thú cưng
              </span>
            </div>
          </div>

          <div className="mb-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Đăng ký tài khoản
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Trở thành thành viên PetUp để nhận nuôi, mua sắm và đồng hành cùng thú cưng
            </p>
          </div>

          {submitError && (
            <ThongBaoNoiTuyen type="error" message={submitError} className="mb-5" />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hoTen" className="block text-sm font-semibold text-slate-800 mb-1">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="hoTen"
                    type="text"
                    value={formData.hoTen}
                    onChange={(e) => handleChange('hoTen', e.target.value)}
                    onBlur={() => handleBlur('hoTen')}
                    placeholder="Nhập họ và tên"
                    className={`block w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      errors.hoTen && touched.hoTen
                        ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                    }`}
                  />
                </div>
                {errors.hoTen && touched.hoTen && (
                  <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.hoTen}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="regUsername" className="block text-sm font-semibold text-slate-800 mb-1">
                  Tên đăng nhập <span className="text-red-500">*</span>
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm font-bold">
                    @
                  </div>
                  <input
                    id="regUsername"
                    type="text"
                    autoComplete="username"
                    value={formData.tenDangNhap}
                    onChange={(e) => handleChange('tenDangNhap', e.target.value)}
                    onBlur={() => handleBlur('tenDangNhap')}
                    placeholder="Nhập tên đăng nhập"
                    className={`block w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      errors.tenDangNhap && touched.tenDangNhap
                        ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                    }`}
                  />
                </div>
                {errors.tenDangNhap && touched.tenDangNhap && (
                  <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.tenDangNhap}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="regEmail" className="block text-sm font-semibold text-slate-800 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="regEmail"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    onBlur={() => handleBlur('email')}
                    placeholder="Nhập địa chỉ email"
                    className={`block w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      errors.email && touched.email
                        ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                    }`}
                  />
                </div>
                {errors.email && touched.email && (
                  <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="regPhone" className="block text-sm font-semibold text-slate-800 mb-1">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    id="regPhone"
                    type="tel"
                    autoComplete="tel"
                    value={formData.soDienThoai}
                    onChange={(e) => handleChange('soDienThoai', e.target.value)}
                    onBlur={() => handleBlur('soDienThoai')}
                    placeholder="Nhập số điện thoại"
                    className={`block w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      errors.soDienThoai && touched.soDienThoai
                        ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                    }`}
                  />
                </div>
                {errors.soDienThoai && touched.soDienThoai && (
                  <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.soDienThoai}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="regPassword" className="block text-sm font-semibold text-slate-800 mb-1">
                Mật khẩu <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="regPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formData.matKhau}
                  onChange={(e) => handleChange('matKhau', e.target.value)}
                  onBlur={() => handleBlur('matKhau')}
                  placeholder="Tối thiểu 6 ký tự, gồm cả chữ và số"
                  className={`block w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm focus:outline-none ${
                    errors.matKhau && touched.matKhau
                      ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {formData.matKhau && (
                <div className="mt-1.5">
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${passwordStrength.color} ${passwordStrength.width} transition-all duration-300`} />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Độ bảo mật: <strong className="text-slate-700">{passwordStrength.label}</strong>
                  </span>
                </div>
              )}
              {errors.matKhau && touched.matKhau && (
                <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.matKhau}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-semibold text-slate-800 mb-1">
                Xác nhận mật khẩu <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formData.xacNhanMatKhau}
                  onChange={(e) => handleChange('xacNhanMatKhau', e.target.value)}
                  onBlur={() => handleBlur('xacNhanMatKhau')}
                  placeholder="Nhập lại chính xác mật khẩu"
                  className={`block w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm focus:outline-none ${
                    errors.xacNhanMatKhau && touched.xacNhanMatKhau
                      ? 'border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.xacNhanMatKhau && touched.xacNhanMatKhau && (
                <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.xacNhanMatKhau}
                </p>
              )}
            </div>

            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={(e) => handleChange('agreeTerms', e.target.checked)}
                  onBlur={() => handleBlur('agreeTerms')}
                  className="w-4 h-4 mt-0.5 text-emerald-600 border-slate-300 rounded cursor-pointer accent-emerald-600"
                />
                <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Tôi đồng ý với <strong className="text-emerald-600">Điều khoản sử dụng</strong> và{' '}
                  <strong className="text-emerald-600">Chính sách bảo mật</strong> của PetUp.
                </span>
              </label>
              {errors.agreeTerms && touched.agreeTerms && (
                <p className="mt-1 ml-6 text-xs text-red-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.agreeTerms}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang tạo tài khoản...
                </>
              ) : (
                'Đăng ký tài khoản'
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Hoặc đăng ký nhanh</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <GoogleSignInButton
            text="signup_with"
            disabled={loading}
            onSuccess={handleComplete}
            onError={(msg) => {
              setSubmitError(msg);
              if (showToast) showToast(msg, 'error');
            }}
          />

          <div className="mt-6 text-center border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-600">
              Đã có tài khoản?{' '}
              <button
                type="button"
                onClick={goToLogin}
                className="font-bold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors ml-1"
              >
                Đăng nhập
              </button>
            </p>
          </div>
        </div>

        {/* CỘT PHẢI: ẢNH TOÀN KHUNG ANIMAL SHELTER */}
        <div
          className="hidden lg:flex lg:col-span-5 p-9 flex-col justify-between relative overflow-hidden text-white bg-cover bg-center"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1000&q=85)'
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
              <PawPrint size={15} /> Gia nhập PetUp
            </span>
          </div>

          <div className="relative z-10 space-y-4">
            <h3 className="text-2xl font-bold text-white leading-snug">
              Mỗi thành viên là một điểm tựa cho các bé.
            </h3>
            <p className="text-sm text-white/80 leading-relaxed">
              Đăng ký tài khoản để gửi hồ sơ nhận nuôi, mua sản phẩm gây quỹ và theo dõi hành trình các bé thú cưng.
            </p>
            <div className="pt-4 border-t border-white/15 space-y-2.5 text-xs text-white/85">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#7ee4d8] flex-shrink-0" />
                <span>Theo dõi tiến độ hồ sơ nhận nuôi minh bạch</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#7ee4d8] flex-shrink-0" />
                <span>Quản lý lịch hẹn bàn giao & báo cáo định kỳ</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#7ee4d8] flex-shrink-0" />
                <span>Bảo mật tài khoản an toàn chuẩn OAuth 2.0 & JWT</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
