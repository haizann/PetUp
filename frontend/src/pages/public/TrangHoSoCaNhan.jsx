import React, { useEffect, useState, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  ShieldCheck,
  Lock,
  KeyRound,
  Camera,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
  RotateCcw,
  BadgeCheck
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { validatePhone } from '../../utils/kiemTraHopLe';
import { useAuth, ROLE_LABELS } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import ThongBaoNoiTuyen from '../../components/common/ThongBaoNoiTuyen';

const getPasswordStrength = (pass) => {
  if (!pass) return { score: 0, label: '', color: 'bg-slate-200', width: 'w-0' };
  let score = 0;
  if (pass.length >= 6) score += 1;
  if (pass.length >= 8) score += 1;
  if (/[A-Za-z]/.test(pass) && /[0-9]/.test(pass)) score += 1;
  if (/[^A-Za-z0-9]/.test(pass)) score += 1;

  if (score <= 1) return { score: 1, label: 'Yếu', color: 'bg-red-500', width: 'w-1/4' };
  if (score === 2) return { score: 2, label: 'Trung bình', color: 'bg-amber-500', width: 'w-2/4' };
  if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'bg-emerald-500', width: 'w-3/4' };
  return { score: 4, label: 'Rất mạnh', color: 'bg-emerald-600', width: 'w-full' };
};

export default function TrangHoSoCaNhan({ embedded = false, showToast: propShowToast }) {
  const { currentUser, updateUser } = useAuth();
  const toastCtx = useToast();
  const notify = propShowToast || toastCtx?.showToast || (() => { });

  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'security'
  const [profile, setProfile] = useState(currentUser || null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    hoTen: '',
    soDienThoai: '',
    ngaySinh: '',
    gioiTinh: '',
    diaChi: '',
    anhDaiDien: ''
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSubmitError, setProfileSubmitError] = useState('');

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    matKhauCu: '',
    matKhauMoi: '',
    xacNhanMatKhauMoi: ''
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});

  const todayIso = new Date().toISOString().split('T')[0];

  const syncFormFromUser = (u) => {
    if (!u) return;
    setProfile(u);
    setFormData({
      hoTen: u.hoTen || '',
      soDienThoai: u.soDienThoai || '',
      ngaySinh: u.ngaySinh ? String(u.ngaySinh).substring(0, 10) : '',
      gioiTinh: u.gioiTinh || '',
      diaChi: u.diaChi || '',
      anhDaiDien: u.anhDaiDien || ''
    });
  };

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoadingProfile(true);
      try {
        const res = await apiClient.getProfile();
        if (!active) return;
        if (res.success && res.data) {
          syncFormFromUser(res.data);
          updateUser(res.data);
        } else if (currentUser) {
          syncFormFromUser(currentUser);
        }
      } catch {
        if (active && currentUser) syncFormFromUser(currentUser);
      } finally {
        if (active) setLoadingProfile(false);
      }
    };
    loadProfile();
    return () => { active = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useRealtimeSync(['users'], async () => {
    try {
      const res = await apiClient.getProfile();
      if (res.success && res.data) {
        setProfile(res.data);
        updateUser(res.data);
      }
    } catch {
      // ignore silent sync error
    }
  }, { enabled: Boolean(currentUser) });

  const validateProfileForm = () => {
    const errs = {};
    if (!formData.hoTen.trim()) {
      errs.hoTen = 'Họ và tên không được để trống';
    } else if (formData.hoTen.trim().length < 2) {
      errs.hoTen = 'Họ và tên phải có ít nhất 2 ký tự';
    }

    const phoneErr = validatePhone(formData.soDienThoai, { required: false });
    if (phoneErr) {
      errs.soDienThoai = phoneErr;
    }

    if (formData.ngaySinh && formData.ngaySinh > todayIso) {
      errs.ngaySinh = 'Ngày sinh không được lớn hơn ngày hiện tại';
    }

    setProfileErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      notify('Vui lòng chọn tập tin hình ảnh hợp lệ (JPG, PNG, WEBP, GIF).', 'warning');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Dung lượng ảnh tối đa là 5MB.', 'warning');
      return;
    }

    setUploadingAvatar(true);
    try {
      const uploadRes = await apiClient.uploadImage(file);
      if (!uploadRes.success || !uploadRes.url) {
        notify(uploadRes.message || 'Không thể tải ảnh đại diện lên.', 'error');
        return;
      }

      const newAvatarUrl = uploadRes.url;
      setFormData((prev) => ({ ...prev, anhDaiDien: newAvatarUrl }));

      // Lưu ngay ảnh đại diện mới vào hồ sơ nếu họ tên hợp lệ
      const safeName = (formData.hoTen || profile?.hoTen || '').trim();
      if (safeName.length >= 2) {
        const updateRes = await apiClient.updateMyProfile({
          hoTen: safeName,
          soDienThoai: formData.soDienThoai.trim() || null,
          ngaySinh: formData.ngaySinh || null,
          gioiTinh: formData.gioiTinh || null,
          diaChi: formData.diaChi.trim() || null,
          anhDaiDien: newAvatarUrl
        });
        if (updateRes.success && updateRes.data) {
          syncFormFromUser(updateRes.data);
          updateUser(updateRes.data);
          notify('Đã cập nhật ảnh đại diện thành công!', 'success');
        } else {
          notify(updateRes.message || 'Đã tải ảnh lên, hãy nhấn Lưu thay đổi để hoàn tất.', 'info');
        }
      }
    } catch (err) {
      notify('Lỗi tải ảnh đại diện: ' + err.message, 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSubmitError('');
    if (!validateProfileForm()) return;

    setSavingProfile(true);
    try {
      const payload = {
        hoTen: formData.hoTen.trim(),
        soDienThoai: formData.soDienThoai.trim() || null,
        ngaySinh: formData.ngaySinh || null,
        gioiTinh: formData.gioiTinh || null,
        diaChi: formData.diaChi.trim() || null,
        anhDaiDien: formData.anhDaiDien || null
      };

      const res = await apiClient.updateMyProfile(payload);
      if (res.success && res.data) {
        syncFormFromUser(res.data);
        updateUser(res.data);
        notify('Cập nhật thông tin cá nhân thành công!', 'success');
      } else {
        if (res.fieldErrors) setProfileErrors((prev) => ({ ...prev, ...res.fieldErrors }));
        const msg = res.message || 'Không thể cập nhật thông tin cá nhân.';
        setProfileSubmitError(msg);
        notify(msg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Lỗi kết nối máy chủ.';
      setProfileSubmitError(msg);
      notify(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    const errs = {};

    const hasExistingPassword = profile?.coMatKhau !== false;
    if (hasExistingPassword && !passwordForm.matKhauCu) {
      errs.matKhauCu = 'Vui lòng nhập mật khẩu hiện tại';
    }
    if (!passwordForm.matKhauMoi) {
      errs.matKhauMoi = 'Vui lòng nhập mật khẩu mới';
    } else if (passwordForm.matKhauMoi.length < 6) {
      errs.matKhauMoi = 'Mật khẩu mới phải có tối thiểu 6 ký tự';
    }
    if (!passwordForm.xacNhanMatKhauMoi) {
      errs.xacNhanMatKhauMoi = 'Vui lòng xác nhận mật khẩu mới';
    } else if (passwordForm.matKhauMoi !== passwordForm.xacNhanMatKhauMoi) {
      errs.xacNhanMatKhauMoi = 'Mật khẩu xác nhận không trùng khớp';
    }

    setPasswordFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPassword(true);
    try {
      const res = await apiClient.changeMyPassword({
        matKhauCu: hasExistingPassword ? passwordForm.matKhauCu : null,
        matKhauMoi: passwordForm.matKhauMoi,
        xacNhanMatKhauMoi: passwordForm.xacNhanMatKhauMoi
      });

      if (res.success) {
        if (res.data) {
          syncFormFromUser(res.data);
          updateUser(res.data);
        }
        setPasswordForm({ matKhauCu: '', matKhauMoi: '', xacNhanMatKhauMoi: '' });
        setPasswordFieldErrors({});
        notify(
          hasExistingPassword
            ? 'Đổi mật khẩu thành công!'
            : 'Thiết lập mật khẩu thành công! Bạn đã có thể đăng nhập bằng tên đăng nhập/email và mật khẩu.',
          'success'
        );
      } else {
        if (res.fieldErrors) setPasswordFieldErrors((prev) => ({ ...prev, ...res.fieldErrors }));
        const msg = res.message || 'Không thể cập nhật mật khẩu.';
        setPasswordError(msg);
        notify(msg, 'error');
      }
    } catch (err) {
      const msg = err.message || 'Lỗi kết nối máy chủ.';
      setPasswordError(msg);
      notify(msg, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const passStrength = getPasswordStrength(passwordForm.matKhauMoi);
  const roleLabel = ROLE_LABELS[profile?.vaiTro] || profile?.vaiTro || 'Khách Hàng';
  const hasPassword = profile?.coMatKhau !== false;
  const isGoogleLinked = Boolean(profile?.daLienKetGoogle);

  const content = (
    <div className="space-y-6">
      {/* HEADER CARD: AVATAR + TRẠNG THÁI TÀI KHOẢN */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="relative group flex-shrink-0">
            {formData.anhDaiDien ? (
              <img
                src={formData.anhDaiDien}
                alt={profile?.hoTen || 'Avatar'}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-100 shadow-sm bg-slate-100"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-extrabold text-3xl flex items-center justify-center shadow-sm">
                {(profile?.hoTen || profile?.tenDangNhap || 'U').charAt(0).toUpperCase()}
              </div>
            )}

            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-md border-2 border-white transition disabled:opacity-60"
              title="Đổi ảnh đại diện"
            >
              {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className="text-xl font-extrabold text-slate-900 truncate">
                {profile?.hoTen || profile?.tenDangNhap || 'Tài khoản PetUp'}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                {roleLabel}
              </span>
            </div>

            <p className="text-xs text-slate-500 truncate">
              @{profile?.tenDangNhap || '—'} • {profile?.email || '—'}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${profile?.trangThai !== false
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                <CheckCircle2 className="w-3 h-3" />
                {profile?.trangThai !== false ? 'Đang hoạt động' : 'Đã khóa'}
              </span>

              {isGoogleLinked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  <BadgeCheck className="w-3 h-3" />
                  Đã liên kết Google
                </span>
              )}

              {!hasPassword && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  <KeyRound className="w-3 h-3" />
                  Chưa thiết lập mật khẩu
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={uploadingAvatar}
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 transition self-start sm:self-center"
        >
          {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
          <span>{uploadingAvatar ? 'Đang tải ảnh...' : 'Thay đổi ảnh đại diện'}</span>
        </button>
      </div>

      {/* TABS: THÔNG TIN CÁ NHÂN / BẢO MẬT & MẬT KHẨU */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="flex border-b border-slate-200 px-4 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 transition inline-flex items-center gap-2 ${activeTab === 'info'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
          >
            <User className="w-4 h-4" />
            Thông tin cá nhân
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 transition inline-flex items-center gap-2 ${activeTab === 'security'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
          >
            <Lock className="w-4 h-4" />
            {hasPassword ? 'Đổi mật khẩu & Bảo mật' : 'Thiết lập mật khẩu'}
          </button>
        </div>

        {loadingProfile ? (
          <div className="p-12 flex flex-col items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
            <span className="text-xs font-medium">Đang tải thông tin tài khoản...</span>
          </div>
        ) : activeTab === 'info' ? (
          <div className="p-6 space-y-6">
            {/* THÔNG TIN ĐỊNH DANH (CHỈ XEM) */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Thông tin tài khoản (không thể tự chỉnh sửa)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-400 block">Tên đăng nhập</span>
                  <span className="text-sm font-bold text-slate-800 break-all">{profile?.tenDangNhap || '—'}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-400 block">Email</span>
                  <span className="text-sm font-bold text-slate-800 break-all">{profile?.email || '—'}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-400 block">Vai trò</span>
                  <span className="text-sm font-bold text-emerald-700">{roleLabel}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-400 block">Trạng thái tài khoản</span>
                  <span className="text-sm font-bold text-slate-800">
                    {profile?.trangThai !== false ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                  </span>
                </div>
              </div>
            </div>

            {profileSubmitError && (
              <ThongBaoNoiTuyen type="error" message={profileSubmitError} />
            )}

            {/* FORM CẬP NHẬT THÔNG TIN CÁ NHÂN */}
            <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Cập nhật thông tin cá nhân
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.hoTen}
                      onChange={(e) => {
                        setFormData({ ...formData, hoTen: e.target.value });
                        setProfileErrors((prev) => ({ ...prev, hoTen: '' }));
                      }}
                      placeholder="Nhập họ và tên"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${profileErrors.hoTen
                        ? 'border-red-400 bg-red-50/30 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                        }`}
                    />
                  </div>
                  {profileErrors.hoTen && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{profileErrors.hoTen}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={formData.soDienThoai}
                      onChange={(e) => {
                        setFormData({ ...formData, soDienThoai: e.target.value });
                        setProfileErrors((prev) => ({ ...prev, soDienThoai: '' }));
                      }}
                      placeholder="Nhập số điện thoại"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${profileErrors.soDienThoai
                        ? 'border-red-400 bg-red-50/30 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                        }`}
                    />
                  </div>
                  {profileErrors.soDienThoai && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{profileErrors.soDienThoai}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ngày sinh
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      max={todayIso}
                      value={formData.ngaySinh}
                      onChange={(e) => {
                        setFormData({ ...formData, ngaySinh: e.target.value });
                        setProfileErrors((prev) => ({ ...prev, ngaySinh: '' }));
                      }}
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${profileErrors.ngaySinh
                        ? 'border-red-400 bg-red-50/30 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                        }`}
                    />
                  </div>
                  {profileErrors.ngaySinh && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{profileErrors.ngaySinh}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Giới tính
                  </label>
                  <select
                    value={formData.gioiTinh}
                    onChange={(e) => setFormData({ ...formData, gioiTinh: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                  >
                    <option value="">-- Chọn giới tính --</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Địa chỉ
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={formData.diaChi}
                    onChange={(e) => setFormData({ ...formData, diaChi: e.target.value })}
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    syncFormFromUser(profile);
                    setProfileErrors({});
                    setProfileSubmitError('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Khôi phục
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm inline-flex items-center gap-2 transition disabled:opacity-60"
                >
                  {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* TRẠNG THÁI PHƯƠNG THỨC ĐĂNG NHẬP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">Mật khẩu PetUp</div>
                    <div className="text-[11px] text-slate-500">
                      {hasPassword ? 'Đã thiết lập mật khẩu (mã hóa BCrypt)' : 'Chưa có mật khẩu — có thể tạo bên dưới'}
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${hasPassword ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                  {hasPassword ? 'Đã bật' : 'Chưa có'}
                </span>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800">Liên kết Google OAuth</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {isGoogleLinked ? (profile?.googleEmail || profile?.email) : 'Chưa liên kết tài khoản Google'}
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold flex-shrink-0 ${isGoogleLinked ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'
                  }`}>
                  {isGoogleLinked ? 'Đã liên kết' : 'Chưa liên kết'}
                </span>
              </div>
            </div>

            {!hasPassword && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                Tài khoản của bạn được tạo qua <strong>Google</strong> và chưa có mật khẩu. Bạn có thể thiết lập mật khẩu bên dưới để đăng nhập thêm bằng tên đăng nhập (<strong>{profile?.tenDangNhap}</strong>) hoặc email.
              </div>
            )}

            {passwordError && (
              <ThongBaoNoiTuyen type="error" message={passwordError} />
            )}

            <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4 max-w-lg">
              {hasPassword && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mật khẩu hiện tại <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showOldPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={passwordForm.matKhauCu}
                      onChange={(e) => {
                        setPasswordForm({ ...passwordForm, matKhauCu: e.target.value });
                        setPasswordError('');
                        setPasswordFieldErrors((prev) => ({ ...prev, matKhauCu: '' }));
                      }}
                      placeholder="Nhập mật khẩu hiện tại"
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none ${passwordFieldErrors.matKhauCu
                        ? 'border-red-400 bg-red-50/30'
                        : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPass(!showOldPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordFieldErrors.matKhauCu && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{passwordFieldErrors.matKhauCu}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {hasPassword ? 'Mật khẩu mới' : 'Thiết lập mật khẩu mới'} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={passwordForm.matKhauMoi}
                    onChange={(e) => {
                      setPasswordForm({ ...passwordForm, matKhauMoi: e.target.value });
                      setPasswordError('');
                      setPasswordFieldErrors((prev) => ({ ...prev, matKhauMoi: '' }));
                    }}
                    placeholder="Tối thiểu 6 ký tự (nên gồm chữ và số)"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none ${passwordFieldErrors.matKhauMoi
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {passwordForm.matKhauMoi && (
                  <div className="mt-1.5">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${passStrength.color} ${passStrength.width} transition-all duration-300`} />
                    </div>
                    <span className="text-[11px] text-slate-500 mt-0.5 block">
                      Độ mạnh: <strong className="text-slate-700">{passStrength.label}</strong>
                    </span>
                  </div>
                )}
                {passwordFieldErrors.matKhauMoi && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{passwordFieldErrors.matKhauMoi}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Xác nhận mật khẩu mới <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={passwordForm.xacNhanMatKhauMoi}
                    onChange={(e) => {
                      setPasswordForm({ ...passwordForm, xacNhanMatKhauMoi: e.target.value });
                      setPasswordError('');
                      setPasswordFieldErrors((prev) => ({ ...prev, xacNhanMatKhauMoi: '' }));
                    }}
                    placeholder="Nhập lại mật khẩu mới"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none ${passwordFieldErrors.xacNhanMatKhauMoi
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {passwordFieldErrors.xacNhanMatKhauMoi && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{passwordFieldErrors.xacNhanMatKhauMoi}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm inline-flex items-center gap-2 transition disabled:opacity-60"
                >
                  {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  {savingPassword
                    ? 'Đang cập nhật...'
                    : (hasPassword ? 'Cập nhật mật khẩu' : 'Thiết lập mật khẩu')}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-5">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Thông tin cá nhân</h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý hồ sơ cá nhân, ảnh đại diện và bảo mật tài khoản PetUp của bạn
          </p>
        </div>
        {content}
      </div>
    </div>
  );
}
