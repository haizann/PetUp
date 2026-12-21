import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, PawPrint, ShoppingCart, User, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ROLE_LABELS } from '../../contexts/XacThucContext';

const NAV_ITEMS = [
  { key: 'home', label: 'Trang Chủ' },
  { key: 'adoption', label: 'Nhận Nuôi' },
  { key: 'shop', label: 'Cửa Hàng' },
  { key: 'donation', label: 'Quyên Góp' },
  { key: 'about', label: 'Giới Thiệu' },
  { key: 'contact', label: 'Liên Hệ' }
];

function NavPawWatermark() {
  return (
    <svg
      className="nav-paw-bg"
      viewBox="0 0 64 64"
      fill="currentColor"
      aria-hidden="true"
    >
      <ellipse cx="16" cy="24" rx="5.5" ry="7.5" transform="rotate(-18 16 24)" />
      <ellipse cx="27" cy="15" rx="5.5" ry="7.8" transform="rotate(-6 27 15)" />
      <ellipse cx="40" cy="16" rx="5.5" ry="7.8" transform="rotate(8 40 16)" />
      <ellipse cx="50" cy="26" rx="5.2" ry="7.2" transform="rotate(22 50 26)" />
      <path d="M32 28c-8.5 0-16 6.8-16 14.2 0 4.8 3.6 8.3 8.4 8.3 2.9 0 5.1-1.2 7.6-1.2s4.7 1.2 7.6 1.2c4.8 0 8.4-3.5 8.4-8.3C48 34.8 40.5 28 32 28z" />
    </svg>
  );
}

export default function Header({
  currentUser,
  currentView,
  setCurrentView,
  cartCount,
  onOpenCart,
  onOpenAuth,
  onLogout,
  onSwitchToAdmin
}) {
  const { pathname } = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const accountRef = useRef(null);
  const isStaffOrAdmin = currentUser && ['ADMIN', 'QUAN_LY', 'NHAN_VIEN_CUU_TRO', 'BAC_SI_THU_Y', 'NHAN_VIEN_CUA_HANG'].includes(currentUser.vaiTro);

  const navigateTo = (view) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
  };

  const activeView = pathname === '/' ? 'home'
    : pathname === '/nhan-nuoi' || pathname.startsWith('/nhan-nuoi/')
      || pathname === '/adoption' || pathname.startsWith('/adoption/') ? 'adoption'
    : pathname === '/cua-hang' || pathname === '/shop'
      || pathname.startsWith('/san-pham/') ? 'shop'
    : pathname === '/quyen-gop' || pathname === '/donation' ? 'donation'
    : pathname === '/gioi-thieu' ? 'about'
    : pathname === '/lien-he' ? 'contact'
    : '';

  useEffect(() => {
    const closeAccount = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setIsAccountOpen(false);
    };
    document.addEventListener('mousedown', closeAccount);
    return () => document.removeEventListener('mousedown', closeAccount);
  }, []);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`public-navbar ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="navbar-container">
        {/* Brand Logo */}
        <div className="navbar-brand" onClick={() => navigateTo('home')}>
          <div className="brand-icon">
            <PawPrint size={20} strokeWidth={2.2} />
          </div>
          <div className="brand-text">
            <span className="brand-title">Danang <span>PetUp</span></span>
          </div>
        </div>

        {/* Nav Links với hiệu ứng dấu chân thú cưng mờ phía sau */}
        <nav className={`navbar-nav ${isMobileMenuOpen ? 'is-open' : ''}`} aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`nav-link ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => navigateTo(item.key)}
              >
                <NavPawWatermark />
                <span className="nav-link-text">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="navbar-actions">
          {/* Cart Button */}
          <button className="cart-btn" onClick={onOpenCart} title="Xem giỏ hàng">
            <ShoppingCart className="cart-icon" size={18} />
            <span className="cart-text">Giỏ hàng</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>

          {/* User state */}
          {currentUser ? (
            <div className="user-dropdown-area" ref={accountRef}>
              <button className="user-info-chip" onClick={() => setIsAccountOpen(value => !value)} aria-expanded={isAccountOpen}>
                <div className="avatar-chip overflow-hidden">
                  {currentUser.anhDaiDien ? (
                    <img
                      src={currentUser.anhDaiDien}
                      alt={currentUser.hoTen || 'Avatar'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentUser.hoTen ? currentUser.hoTen.charAt(0).toUpperCase() : 'U'
                  )}
                </div>
                <div className="user-info-text">
                  <span className="user-name">{currentUser.hoTen || currentUser.tenDangNhap}</span>
                  <span className="user-role-label">{ROLE_LABELS[currentUser.vaiTro] || currentUser.vaiTro}</span>
                </div>
                <ChevronDown size={14} className="account-chevron" />
              </button>
              {isAccountOpen && <div className="account-menu">
                <div className="account-menu-heading"><User size={16} /> Quản lý nhận nuôi & Tài khoản</div>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('accountProfile'); }}>Thông tin cá nhân</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('account'); }}>Tổng quan nhận nuôi</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('accountAdoptions'); }}>Đơn đăng ký nhận nuôi</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('accountAppointments'); }}>Lịch hẹn nhận nuôi</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('accountAdoptedPets'); }}>Thú cưng đã nhận nuôi</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('accountReports'); }}>Báo cáo sau nhận nuôi</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('accountOrders'); }}>Đơn hàng của tôi</button>
                <button onClick={() => { setIsAccountOpen(false); navigateTo('donation'); }}>Lịch sử quyên góp</button>
                {isStaffOrAdmin && <button className="account-admin-link" onClick={onSwitchToAdmin}>Cổng quản lý</button>}
                <button className="account-logout-link" onClick={() => { setIsAccountOpen(false); onLogout(); }}>Đăng xuất</button>
              </div>}

              {isStaffOrAdmin && (
                <button
                  className="management-link"
                  onClick={onSwitchToAdmin}
                  title="Vào hệ thống quản lý nội bộ"
                >
                  Cổng quản lý
                </button>
              )}
            </div>
          ) : (
            <div className="auth-buttons">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAuth('login')}
              >
                Đăng Nhập
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenAuth('register')}
              >
                Đăng Ký
              </button>
            </div>
          )}
        </div>
        <button className="mobile-menu-toggle" onClick={() => setIsMobileMenuOpen(value => !value)} aria-label="Mở menu">
          {isMobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
    </header>
  );
}
