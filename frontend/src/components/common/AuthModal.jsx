import React, { useState, useEffect } from 'react';
import { PawPrint, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/XacThucContext';
import GoogleSignInButton from './GoogleSignInButton';
import ThongBaoNoiTuyen from './ThongBaoNoiTuyen';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';

export default function AuthModal({ isOpen, onClose, initialTab = 'login', onAuthSuccess, showToast }) {
  const { login, register } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regData, setRegData] = useState({
    hoTen: '',
    tenDangNhap: '',
    email: '',
    matKhau: '',
    xacNhanMatKhau: '',
    soDienThoai: '',
    diaChi: ''
  });

  useEffect(() => {
    setTab(initialTab);
    setErrorMsg('');
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const handleSuccess = (user, message) => {
    if (showToast) showToast(message, 'success');
    if (onAuthSuccess) onAuthSuccess(user);
    onClose();
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg('Vui lòng nhập đầy đủ Tên đăng nhập/Email và Mật khẩu');
      return;
    }

    setLoading(true);
    const res = await login(loginIdentifier.trim(), loginPassword);
    setLoading(false);

    if (res.success && res.data) {
      setLoginPassword('');
      handleSuccess(res.data, `Đăng nhập thành công! Chào mừng ${res.data.hoTen || res.data.tenDangNhap}`);
    } else {
      const msg = res.message || 'Đăng nhập thất bại. Kiểm tra lại thông tin.';
      setErrorMsg(msg);
      if (showToast) showToast(msg, 'error');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!regData.hoTen.trim() || !regData.tenDangNhap.trim() || !regData.email.trim() || !regData.matKhau) {
      setErrorMsg('Vui lòng điền đầy đủ Họ tên, Tên đăng nhập, Email và Mật khẩu');
      return;
    }
    const emailErr = validateEmail(regData.email, { required: true });
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    const phoneErr = validatePhone(regData.soDienThoai, { required: false });
    if (phoneErr) {
      setErrorMsg(phoneErr);
      return;
    }
    if (regData.matKhau.length < 6) {
      setErrorMsg('Mật khẩu phải có tối thiểu 6 ký tự');
      return;
    }
    if (regData.matKhau !== regData.xacNhanMatKhau) {
      setErrorMsg('Mật khẩu xác nhận không trùng khớp');
      return;
    }

    setLoading(true);
    const res = await register({
      hoTen: regData.hoTen.trim(),
      tenDangNhap: regData.tenDangNhap.trim().toLowerCase(),
      email: regData.email.trim().toLowerCase(),
      matKhau: regData.matKhau,
      xacNhanMatKhau: regData.xacNhanMatKhau,
      soDienThoai: regData.soDienThoai.trim(),
      diaChi: regData.diaChi.trim()
    });
    setLoading(false);

    if (res.success && res.data) {
      setRegData((prev) => ({ ...prev, matKhau: '', xacNhanMatKhau: '' }));
      handleSuccess(res.data, 'Đăng ký tài khoản thành công!');
    } else {
      const msg = res.message || 'Đăng ký thất bại. Email hoặc tên đăng nhập có thể đã được sử dụng.';
      setErrorMsg(msg);
      if (showToast) showToast(msg, 'error');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-container auth-modal-box">
        <button className="modal-close-btn" onClick={onClose} aria-label="Đóng">✕</button>

        <div className="auth-modal-header">
          <div className="auth-brand-icon"><PawPrint size={26} /></div>
          <h3>PetUp Đà Nẵng</h3>
          <p className="auth-subtitle">Trung tâm cứu trợ & Cửa hàng thú cưng</p>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${tab === 'login' ? 'active' : ''}`}
              onClick={() => { setTab('login'); setErrorMsg(''); }}
            >
              Đăng Nhập
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${tab === 'register' ? 'active' : ''}`}
              onClick={() => { setTab('register'); setErrorMsg(''); }}
            >
              Đăng Ký
            </button>
          </div>
        </div>

        {errorMsg && (
          <ThongBaoNoiTuyen type="error" message={errorMsg} className="mb-4" />
        )}

        {tab === 'login' ? (
          <div>
            <form onSubmit={handleLoginSubmit} className="auth-form">
              <div className="form-group">
                <label>Tên đăng nhập hoặc Email *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập tên đăng nhập hoặc email"
                  value={loginIdentifier}
                  onChange={e => setLoginIdentifier(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Mật khẩu *</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Nhập mật khẩu..."
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.8rem', fontSize: '0.95rem', fontWeight: 700 }}
                disabled={loading}
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Đang xác thực...</span>
                ) : 'Đăng Nhập'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-[11px] font-medium text-slate-400 uppercase">Hoặc</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <GoogleSignInButton
              text="signin_with"
              disabled={loading}
              onSuccess={(user) => handleSuccess(user, `Đăng nhập Google thành công! Chào mừng ${user.hoTen || user.email}`)}
              onError={(msg) => setErrorMsg(msg)}
            />
          </div>
        ) : (
          <div>
            <form onSubmit={handleRegisterSubmit} className="auth-form">
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Họ và tên *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nguyễn Văn An"
                    value={regData.hoTen}
                    onChange={e => setRegData({ ...regData, hoTen: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Tên đăng nhập *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="nguyenvanan"
                    value={regData.tenDangNhap}
                    onChange={e => setRegData({ ...regData, tenDangNhap: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Địa chỉ Email *</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="an.nguyen@example.com"
                  value={regData.email}
                  onChange={e => setRegData({ ...regData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Mật khẩu *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Tối thiểu 6 ký tự"
                    value={regData.matKhau}
                    onChange={e => setRegData({ ...regData, matKhau: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Xác nhận mật khẩu *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Nhập lại mật khẩu"
                    value={regData.xacNhanMatKhau}
                    onChange={e => setRegData({ ...regData, xacNhanMatKhau: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Số điện thoại</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="0901234567"
                    value={regData.soDienThoai}
                    onChange={e => setRegData({ ...regData, soDienThoai: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Địa chỉ</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Quận Hải Châu, TP Đà Nẵng"
                    value={regData.diaChi}
                    onChange={e => setRegData({ ...regData, diaChi: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.8rem', fontSize: '0.95rem', fontWeight: 700 }}
                disabled={loading}
              >
                {loading ? 'Đang tạo tài khoản...' : 'Tạo Tài Khoản'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-[11px] font-medium text-slate-400 uppercase">Hoặc</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <GoogleSignInButton
              text="signup_with"
              disabled={loading}
              onSuccess={(user) => handleSuccess(user, `Đăng ký bằng Google thành công! Chào mừng ${user.hoTen || user.email}`)}
              onError={(msg) => setErrorMsg(msg)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
