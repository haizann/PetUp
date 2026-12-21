import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { apiClient } from './services/dichVuApi';
import { useRealtimeSync } from './services/dongBoThoiGianThuc';
import './styles/giao-dien-cong-khai.css';
import { useAuth, ADMIN_DEFAULT_ROUTES } from './contexts/XacThucContext';
import { useToast } from './contexts/ThongBaoContext';

// Admin Layout & ProtectedRoute
import AdminLayout from './components/admin/AdminLayout';
import ProtectedRoute from './components/admin/ProtectedRoute';

// Admin Pages
import DashboardPage from './pages/admin/BangDieuKhien';
import PetManagementPage from './pages/admin/QuanLyThuCung';
import AdoptionPostPage from './pages/admin/QuanLyBaiDangNhanNuoi';
import AdoptionApplicationPage from './pages/admin/QuanLyDonNhanNuoi';
import SurveyQuestionPage from './pages/admin/QuanLyCauHoiKhaoSat';
import HandoverPage from './pages/admin/QuanLyBanGiaoThuCung';
import PostAdoptionReportPage from './pages/admin/QuanLyBaoCaoSauNhanNuoi';
import VaccineManagementPage from './pages/admin/QuanLyVacXin';
import ProductPage from './pages/admin/QuanLySanPham';
import CategoryPage from './pages/admin/QuanLyDanhMucSanPham';
import WarehousePage from './pages/admin/QuanLyKhoHang';
import SupplierPage from './pages/admin/QuanLyNhaCungCap';
import InventoryImportPage from './pages/admin/QuanLyPhieuNhapKho';
import OrderPage from './pages/admin/QuanLyDonHang';
import DeliveryPage from './pages/admin/QuanLyGiaoHang';
import PromotionPage from './pages/admin/QuanLyKhuyenMai';
import UserManagementPage from './pages/admin/QuanLyNguoiDung';
import StaffManagementPage from './pages/admin/QuanLyNhanVien';
import VetManagementPage from './pages/admin/QuanLyBacSiThuY';
import DonationManagementPage from './pages/admin/QuanLyQuyenGop';
import AnalyticsReportPage from './pages/admin/ThongKeBaoCao';
import AdminChatPage from './pages/admin/QuanLyChatTrucTuyen';
import ContactManagementPage from './pages/admin/QuanLyLienHe';

// Public Pages
import Header from './components/common/Header';
import Footer from './components/common/Footer';
import ScrollRevealManager from './components/common/ScrollRevealManager';
import AuthModal from './components/common/AuthModal';
import CartDrawer from './components/common/CartDrawer';
import ChatWidget from './components/common/ChatWidget';
import HomePage from './pages/home/TrangChu';
import AdoptionPage from './pages/rescue/TrangNhanNuoi';
import AdoptionDetailPage from './pages/rescue/ChiTietThuCungNhanNuoi';
import AdoptionRegistrationPage from './pages/rescue/TrangDangKyNhanNuoi';
import ShopPage from './pages/shop/TrangCuaHang';
import DonationPublicPage from './pages/home/TrangQuyenGop';
import ProductDetailPage from './pages/shop/ChiTietSanPham';
import CartPage from './pages/shop/TrangGioHang';
import CheckoutPage from './pages/shop/TrangThanhToan';
import NcbPaymentGatewayPage from './pages/shop/TrangCongThanhToanNganHang';
import { AboutPage, ContactPage } from './pages/public/TrangGioiThieuLienHe';
import AccountPage from './pages/public/TrangTaiKhoan';
import ProfilePage from './pages/public/TrangHoSoCaNhan';
import AdoptionBundleShopPage from './pages/public/TrangMuaKemNhanNuoi';

// Auth Pages
import LoginPage from './pages/auth/TrangDangNhap';
import RegisterPage from './pages/auth/TrangDangKy';
import ForgotPasswordPage from './pages/auth/TrangQuenMatKhau';

// ==========================================
// PUBLIC LAYOUT WRAPPER
// ==========================================
function PublicLayout() {
  const { currentUser, authLoading, logout, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [currentView, setCurrentView] = useState('home');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [cart, setCart] = useState({ chiTietGioHangs: [] });

  const [pets, setPets] = useState([]);
  const [petStats, setPetStats] = useState({ dangChamSoc: 0, daCoMaiAm: 0, dangTimChu: 0 });
  const [posts, setPosts] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadPublicData = useCallback(async ({ silent = false, domains = ['*'] } = {}) => {
    if (!silent) setLoading(true);
    const dSet = new Set(domains || ['*']);
    const all = dSet.has('*');
    const needPets = all || ['pets', 'posts', 'adoptions', 'handovers', 'medical', 'reports'].some(d => dSet.has(d));
    const needShop = all || ['products', 'categories', 'inventory', 'orders'].some(d => dSet.has(d));
    const needDonations = all || dSet.has('donations');
    const needCart = all || needShop || dSet.has('cart');

    try {
      const tasks = [];
      if (needPets) {
        tasks.push(
          apiClient.getAdoptionPets({ page: 0, size: 8 }).then(r => { if (r.success) setPets(r.data?.content || []); }),
          apiClient.getPetPublicStats().then(r => { if (r.success && r.data) setPetStats(r.data); }),
          apiClient.getBaiDang().then(r => { if (r.success) setPosts(r.data || []); })
        );
      }
      if (needShop) {
        tasks.push(
          apiClient.getShopProducts({ page: 0, size: 12 }).then(r => { if (r.success) setProducts(r.data?.content || []); }),
          apiClient.getCategories().then(r => { if (r.success) setCategories(r.data || []); })
        );
      }
      if (needDonations) {
        tasks.push(
          apiClient.getDonations().then(r => { if (r.success) setDonations(r.data || []); })
        );
      }
      if (needCart) {
        if (currentUser) {
          tasks.push(
            apiClient.getCart().then(cartRes => {
              if (cartRes.success && cartRes.data) {
                setCart(cartRes.data);
                localStorage.setItem('petup_cart', JSON.stringify(cartRes.data));
              }
            })
          );
        } else {
          setCart({ chiTietGioHangs: [] });
          localStorage.removeItem('petup_cart');
        }
      }
      await Promise.allSettled(tasks);
    } catch (e) {
      if (!silent) showToast('Lỗi tải dữ liệu: ' + e.message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [currentUser, showToast]);

  useEffect(() => { loadPublicData(); }, [currentUser?.id]);

  useRealtimeSync(
    ['pets', 'posts', 'adoptions', 'handovers', 'medical', 'reports', 'products', 'categories', 'inventory', 'orders', 'donations', 'cart'],
    (payload) => {
      loadPublicData({ silent: true, domains: payload?.domains || ['*'] });
    }
  );

  const refreshCart = async () => {
    if (!currentUser) return;
    try {
      const cartRes = await apiClient.getCart();
      if (cartRes.success && cartRes.data) {
        setCart(cartRes.data);
        localStorage.setItem('petup_cart', JSON.stringify(cartRes.data));
      }
    } catch {
      // ignore
    }
  };

  const cartCount = (cart.chiTietGioHangs || []).reduce((s, i) => s + (Number(i.soLuong) || 0), 0);

  const handleAddToCart = async (product, qty = 1, skipBackendSync = false) => {
    if (!currentUser) {
      showToast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!', 'warning');
      openAuth('login');
      return false;
    }
    if (!product || !product.id) return false;
    const maxStock = product.soLuongTon !== undefined && product.soLuongTon !== null ? Number(product.soLuongTon) : 9999;
    if (maxStock <= 0) {
      showToast(`Sản phẩm "${product.tenSanPham}" hiện đã hết hàng!`, 'warning');
      return false;
    }

    const effectivePrice = Number(product.giaSauGiam ?? product.giaBan ?? 0);

    if (!skipBackendSync) {
      try {
        const res = await apiClient.addToCart(product.id, qty);
        if (res.success && res.data) {
          setCart(res.data);
          localStorage.setItem('petup_cart', JSON.stringify(res.data));
          return true;
        } else if (!res.success) {
          showToast(res.message || 'Không thể thêm vào giỏ hàng', 'warning');
          return false;
        }
      } catch (err) {
        showToast(err.message || 'Lỗi đồng bộ giỏ hàng', 'error');
        return false;
      }
    }

    setCart(prev => {
      const items = prev.chiTietGioHangs || [];
      const existing = items.find(i => String(i.sanPhamId) === String(product.id));
      let updatedItems;
      if (existing) {
        const nextQty = Math.min(Number(existing.soLuong || 0) + Number(qty), maxStock);
        updatedItems = items.map(i =>
          String(i.sanPhamId) === String(product.id)
            ? {
              ...i,
              soLuong: nextQty,
              soLuongTon: maxStock,
              giaBan: Number(product.giaBan || i.giaBan || 0),
              phanTramGiam: product.phanTramGiam ?? i.phanTramGiam ?? 0,
              giaSauGiam: effectivePrice,
              thanhTien: nextQty * effectivePrice
            }
            : i
        );
      } else {
        const safeQty = Math.min(Number(qty), maxStock);
        updatedItems = [
          ...items,
          {
            id: 'item_' + Date.now() + '_' + product.id,
            sanPhamId: product.id,
            tenSanPham: product.tenSanPham,
            giaBan: Number(product.giaBan) || 0,
            phanTramGiam: product.phanTramGiam || 0,
            giaSauGiam: effectivePrice,
            duongDanAnh: product.duongDanAnh,
            soLuong: safeQty,
            soLuongTon: maxStock,
            donViTinh: product.donViTinh || 'Sản phẩm',
            trangThaiSanPham: product.trangThai || 'DANG_BAN',
            thanhTien: effectivePrice * safeQty
          }
        ];
      }
      const newCart = { ...prev, chiTietGioHangs: updatedItems };
      localStorage.setItem('petup_cart', JSON.stringify(newCart));
      return newCart;
    });
    return true;
  };

  const handleUpdateCartQty = async (itemId, qty) => {
    const safeQty = Math.max(1, Number(qty) || 1);
    if (currentUser && itemId && !String(itemId).startsWith('item_')) {
      try {
        const res = await apiClient.updateCartItem(itemId, safeQty);
        if (res.success && res.data) {
          setCart(res.data);
          localStorage.setItem('petup_cart', JSON.stringify(res.data));
          return true;
        } else if (!res.success) {
          showToast(res.message || 'Số lượng vượt quá tồn kho hiện có', 'warning');
          return false;
        }
      } catch (err) {
        showToast(err.message || 'Không thể cập nhật số lượng', 'error');
        return false;
      }
    }

    setCart(prev => {
      const updated = (prev.chiTietGioHangs || []).map(i => {
        if (String(i.id) !== String(itemId)) return i;
        const maxStock = i.soLuongTon !== undefined && i.soLuongTon !== null ? Number(i.soLuongTon) : 9999;
        const clampedQty = Math.min(safeQty, maxStock);
        const unitPrice = Number(i.giaSauGiam ?? i.giaBan ?? 0);
        return { ...i, soLuong: clampedQty, thanhTien: clampedQty * unitPrice };
      });
      const nc = { ...prev, chiTietGioHangs: updated };
      localStorage.setItem('petup_cart', JSON.stringify(nc));
      return nc;
    });
    return true;
  };

  const handleRemoveCartItem = async (itemId) => {
    if (currentUser && itemId && !String(itemId).startsWith('item_')) {
      try {
        const res = await apiClient.removeCartItem(itemId);
        if (res.success && res.data) {
          setCart(res.data);
          localStorage.setItem('petup_cart', JSON.stringify(res.data));
          return;
        }
      } catch {
        // fallback update local
      }
    }
    setCart(prev => {
      const updated = (prev.chiTietGioHangs || []).filter(i => String(i.id) !== String(itemId));
      const nc = { ...prev, chiTietGioHangs: updated };
      localStorage.setItem('petup_cart', JSON.stringify(nc));
      return nc;
    });
  };

  const handleClearCart = () => {
    const empty = { chiTietGioHangs: [] };
    setCart(empty);
    localStorage.removeItem('petup_cart');
    if (currentUser) apiClient.clearCart().catch(() => { });
  };

  const handleLogout = async () => {
    await logout();
    setCart({ chiTietGioHangs: [] });
    localStorage.removeItem('petup_cart');
    showToast('Đã đăng xuất an toàn', 'info');
    navigate('/');
  };

  const handleGoToAdmin = () => {
    const target = ADMIN_DEFAULT_ROUTES[currentUser?.vaiTro] || '/admin';
    navigate(target);
  };

  const handlePublicNavigate = (view) => {
    const routes = {
      home: '/',
      adoption: '/nhan-nuoi',
      shop: '/cua-hang',
      donation: '/quyen-gop',
      about: '/gioi-thieu',
      contact: '/lien-he',
      cart: '/gio-hang',
      account: '/tai-khoan',
      accountProfile: '/tai-khoan/thong-tin-ca-nhan',
      accountAdoptions: '/tai-khoan/don-nhan-nuoi',
      accountAppointments: '/tai-khoan/lich-hen',
      accountAdoptedPets: '/tai-khoan/thu-cung-da-nhan',
      accountReports: '/tai-khoan/bao-cao',
      accountOrders: '/tai-khoan/don-hang'
    };
    const path = routes[view] || (typeof view === 'string' && view.startsWith('/') ? view : '/');
    setCurrentView(view);
    navigate(path);
  };

  const requireAuthElement = (element) => {
    if (authLoading) {
      return (
        <div className="min-h-[50vh] flex items-center justify-center text-sm text-slate-500">
          Đang khôi phục phiên đăng nhập...
        </div>
      );
    }
    return currentUser ? element : <Navigate to="/login" replace />;
  };

  const openAuth = (tab = 'login') => {
    if (tab === 'login') navigate('/login');
    else if (tab === 'register') navigate('/register');
    else { setAuthModalTab(tab); setIsAuthModalOpen(true); }
  };

  return (
    <div className="public-layout">
      <ScrollRevealManager />
      <Header
        currentUser={currentUser}
        currentView={currentView}
        setCurrentView={handlePublicNavigate}
        cartCount={cartCount}
        onOpenCart={() => {
          if (!currentUser) {
            showToast('Vui lòng đăng nhập để xem giỏ hàng!', 'warning');
            openAuth('login');
            return;
          }
          navigate('/gio-hang');
        }}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
        onSwitchToAdmin={handleGoToAdmin}
      />

      <main className="public-content-area">
        <Routes>
          <Route path="/san-pham/:id" element={<ProductDetailPage products={products} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} currentUser={currentUser} onOpenAuth={openAuth} showToast={showToast} />} />
          <Route path="/cua-hang" element={<ShopPage products={products} categories={categories} loading={loading} onAddToCart={handleAddToCart} onOpenCart={() => { if (!currentUser) { showToast('Vui lòng đăng nhập để xem giỏ hàng!', 'warning'); openAuth('login'); return; } navigate('/gio-hang'); }} onOpenProductDetail={product => navigate(`/san-pham/${product.id}`)} showToast={showToast} />} />
          <Route path="/quyen-gop" element={<DonationPublicPage donations={donations} currentUser={currentUser} onRefreshDonations={loadPublicData} showToast={showToast} />} />
          <Route path="/gioi-thieu" element={<AboutPage />} />
          <Route path="/lien-he" element={<ContactPage currentUser={currentUser} showToast={showToast} />} />
          <Route path="/thong-tin-ca-nhan" element={requireAuthElement(<ProfilePage showToast={showToast} />)} />
          <Route path="/tai-khoan" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/thong-tin-ca-nhan" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/don-nhan-nuoi" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/don-nhan-nuoi/:id/mua-kem" element={requireAuthElement(<AdoptionBundleShopPage currentUser={currentUser} showToast={showToast} />)} />
          <Route path="/tai-khoan/don-nhan-nuoi/:id" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/lich-hen" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/thu-cung-da-nhan" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/bao-cao" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/bao-cao/:id" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/don-hang" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/tai-khoan/don-hang/:id" element={requireAuthElement(<AccountPage currentUser={currentUser} showToast={showToast} onAddToCart={handleAddToCart} onRefreshCart={refreshCart} />)} />
          <Route path="/gio-hang" element={requireAuthElement(<CartPage cart={cart} currentUser={currentUser} onUpdateQuantity={handleUpdateCartQty} onRemoveItem={handleRemoveCartItem} onClearCart={handleClearCart} onRefreshCart={refreshCart} onOpenAuth={openAuth} onOpenCheckout={() => navigate('/thanh-toan')} onOpenShop={() => navigate('/cua-hang')} showToast={showToast} />)} />
          <Route path="/thanh-toan" element={requireAuthElement(<CheckoutPage cart={cart} currentUser={currentUser} onRefreshCart={refreshCart} showToast={showToast} />)} />
          <Route path="/thanh-toan/ngan-hang" element={requireAuthElement(<NcbPaymentGatewayPage currentUser={currentUser} onRefreshCart={refreshCart} showToast={showToast} />)} />
          <Route path="/thanh-toan/ngan-hang/:orderId" element={requireAuthElement(<NcbPaymentGatewayPage currentUser={currentUser} onRefreshCart={refreshCart} showToast={showToast} />)} />
          <Route path="/adoption/:id" element={
            <AdoptionDetailPage
              pets={pets} posts={posts} currentUser={currentUser}
              onOpenAuth={(tab) => { setAuthModalTab(tab); setIsAuthModalOpen(true); }}
            />
          } />
          <Route path="/nhan-nuoi/:id/dang-ky" element={
            requireAuthElement(<AdoptionRegistrationPage pets={pets} posts={posts} currentUser={currentUser} showToast={showToast} />)
          } />
          <Route path="/nhan-nuoi/:id" element={
            <AdoptionDetailPage
              pets={pets} posts={posts} currentUser={currentUser}
              onOpenAuth={(tab) => { setAuthModalTab(tab); setIsAuthModalOpen(true); }}
            />
          } />
          <Route path="/" element={
            <HomePage
              pets={pets} petStats={petStats} posts={posts} products={products} categories={categories} donations={donations}
              loading={loading}
              onNavigate={handlePublicNavigate}
              onOpenAdoptionModal={pet => navigate(`/nhan-nuoi/${pet.id}`)}
              onOpenApplyAdoption={pet => {
                if (!currentUser) {
                  showToast('Vui lòng đăng nhập trước khi gửi hồ sơ nhận nuôi', 'info');
                  openAuth('login');
                  return;
                }
                navigate(`/nhan-nuoi/${pet.id}/dang-ky`);
              }}
              onOpenProductDetail={product => navigate(`/san-pham/${product.id}`)}
              onAddToCart={handleAddToCart}
              showToast={showToast}
            />
          } />
          <Route path="/adoption" element={
            <AdoptionPage
              pets={pets} posts={posts} currentUser={currentUser}
              onOpenAuth={(tab) => { setAuthModalTab(tab); setIsAuthModalOpen(true); }}
              showToast={showToast}
            />
          } />
          <Route path="/nhan-nuoi" element={
            <AdoptionPage
              pets={pets} posts={posts} currentUser={currentUser}
              onOpenAuth={(tab) => { setAuthModalTab(tab); setIsAuthModalOpen(true); }}
              showToast={showToast}
            />
          } />
          <Route path="/shop" element={
            <ShopPage
              products={products} categories={categories}
              loading={loading}
              onAddToCart={handleAddToCart}
              onOpenCart={() => setIsCartOpen(true)}
              onOpenProductDetail={product => navigate(`/san-pham/${product.id}`)}
              showToast={showToast}
            />
          } />
          <Route path="/donation" element={
            <DonationPublicPage
              donations={donations} currentUser={currentUser}
              onRefreshDonations={loadPublicData}
              showToast={showToast}
            />
          } />
        </Routes>
      </main>

      <Footer
        setCurrentView={handlePublicNavigate}
        onOpenAuth={openAuth}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        initialTab={authModalTab}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          if (user && updateUser) updateUser(user);
          loadPublicData();
        }}
        showToast={showToast}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        currentUser={currentUser}
        onOpenAuth={(tab) => { setAuthModalTab(tab); setIsAuthModalOpen(true); }}
        showToast={showToast}
      />

      <ChatWidget
        currentUser={currentUser}
        onOpenAuth={openAuth}
      />
    </div>
  );
}

// ==========================================
// LOGIN PAGE WRAPPER
// ==========================================
function LoginPageWrapper() {
  const { currentUser, authLoading, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const ADMIN_ROLES = ['ADMIN', 'QUAN_LY', 'NHAN_VIEN_CUU_TRO', 'BAC_SI_THU_Y', 'NHAN_VIEN_CUA_HANG'];

  const handleLoginSuccess = (user) => {
    if (updateUser) updateUser(user);
    if (ADMIN_ROLES.includes(user?.vaiTro)) {
      const target = ADMIN_DEFAULT_ROUTES[user?.vaiTro] || '/admin/users';
      navigate(target, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  if (authLoading) return null;

  if (currentUser) {
    const defaultRoute = ADMIN_DEFAULT_ROUTES[currentUser.vaiTro] || '/';
    return <Navigate to={defaultRoute} replace />;
  }

  return (
    <LoginPage
      onLoginSuccess={handleLoginSuccess}
      onNavigateRegister={() => navigate('/register')}
      onBackHome={() => navigate('/')}
      showToast={showToast}
    />
  );
}

function RegisterPageWrapper() {
  const { currentUser, authLoading, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (authLoading) return null;
  if (currentUser) {
    const defaultRoute = ADMIN_DEFAULT_ROUTES[currentUser.vaiTro] || '/';
    return <Navigate to={defaultRoute} replace />;
  }

  return (
    <RegisterPage
      onRegisterSuccess={(user) => {
        if (user && updateUser) updateUser(user);
        const defaultRoute = ADMIN_DEFAULT_ROUTES[user?.vaiTro] || '/';
        navigate(defaultRoute, { replace: true });
      }}
      onNavigateLogin={() => navigate('/login')}
      onBackHome={() => navigate('/')}
      showToast={showToast}
    />
  );
}

// ==========================================
// ADMIN DEFAULT REDIRECT (theo vai trò)
// ==========================================
function AdminDefaultRedirect() {
  const { currentUser, authLoading } = useAuth();
  if (authLoading) return null;
  if (!currentUser) return <Navigate to="/login" replace />;
  const defaultRoute = ADMIN_DEFAULT_ROUTES[currentUser.vaiTro] || '/';
  return <Navigate to={defaultRoute} replace />;
}

// ==========================================
// ROOT APP
// ==========================================
export default function App() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/login" element={<LoginPageWrapper />} />
      <Route path="/register" element={<RegisterPageWrapper />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Admin routes - bọc bởi AdminLayout */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDefaultRedirect />} />

        {/* Thông tin cá nhân (tất cả vai trò nhân viên / quản trị) */}
        <Route path="profile" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'QUAN_LY', 'NHAN_VIEN_CUU_TRO', 'BAC_SI_THU_Y', 'NHAN_VIEN_CUA_HANG']}>
            <ProfilePage embedded />
          </ProtectedRoute>
        } />

        {/* Hộp thư Chat Realtime hỗ trợ khách hàng */}
        <Route path="chat" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'QUAN_LY', 'NHAN_VIEN_CUU_TRO', 'BAC_SI_THU_Y', 'NHAN_VIEN_CUA_HANG']}>
            <AdminChatPage />
          </ProtectedRoute>
        } />

        {/* Lời nhắn liên hệ từ trang /lien-he */}
        <Route path="contacts" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'QUAN_LY', 'NHAN_VIEN_CUU_TRO', 'NHAN_VIEN_CUA_HANG']}>
            <ContactManagementPage />
          </ProtectedRoute>
        } />
        <Route path="lien-he" element={<Navigate to="/admin/contacts" replace />} />

        {/* 1. Trang tổng quan */}
        <Route path="dashboard" element={
          <ProtectedRoute allowedRoles={['QUAN_LY']}>
            <DashboardPage />
          </ProtectedRoute>
        } />

        {/* 2. Quản lý cứu trợ */}
        <Route path="pets" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUU_TRO', 'BAC_SI_THU_Y']}>
            <PetManagementPage />
          </ProtectedRoute>
        } />
        <Route path="thu-cung" element={<Navigate to="/admin/pets" replace />} />
        <Route path="tiep-nhan" element={<Navigate to="/admin/pets" replace />} />

        <Route path="adoption-posts" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUU_TRO']}>
            <AdoptionPostPage />
          </ProtectedRoute>
        } />
        <Route path="bai-dang" element={<Navigate to="/admin/adoption-posts" replace />} />

        <Route path="adoptions" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUU_TRO']}>
            <AdoptionApplicationPage />
          </ProtectedRoute>
        } />
        <Route path="ho-so-nhan-nuoi" element={<Navigate to="/admin/adoptions" replace />} />

        <Route path="survey-questions" element={
          <ProtectedRoute allowedRoles={['QUAN_LY']}>
            <SurveyQuestionPage />
          </ProtectedRoute>
        } />
        <Route path="cau-hoi-khao-sat" element={<Navigate to="/admin/survey-questions" replace />} />

        <Route path="handovers" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUU_TRO']}>
            <HandoverPage />
          </ProtectedRoute>
        } />
        <Route path="phieu-ban-giao" element={<Navigate to="/admin/handovers" replace />} />

        <Route path="post-adoption-reports" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUU_TRO']}>
            <PostAdoptionReportPage />
          </ProtectedRoute>
        } />
        <Route path="bao-cao" element={<Navigate to="/admin/post-adoption-reports" replace />} />

        <Route path="vaccines" element={
          <ProtectedRoute allowedRoles={['BAC_SI_THU_Y']}>
            <VaccineManagementPage />
          </ProtectedRoute>
        } />
        <Route path="vac-xin" element={<Navigate to="/admin/vaccines" replace />} />
        <Route path="health-records" element={<Navigate to="/admin/pets" replace />} />
        <Route path="ho-so-y-te" element={<Navigate to="/admin/pets" replace />} />
        <Route path="lich-su-tiem-chung" element={<Navigate to="/admin/vaccines" replace />} />

        {/* 3. Quản lý kinh doanh */}
        <Route path="products" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <ProductPage />
          </ProtectedRoute>
        } />
        <Route path="san-pham" element={<Navigate to="/admin/products" replace />} />

        <Route path="categories" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <CategoryPage />
          </ProtectedRoute>
        } />
        <Route path="danh-muc" element={<Navigate to="/admin/categories" replace />} />

        <Route path="warehouse" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <WarehousePage />
          </ProtectedRoute>
        } />
        <Route path="kho-hang" element={<Navigate to="/admin/warehouse" replace />} />

        <Route path="suppliers" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <SupplierPage />
          </ProtectedRoute>
        } />
        <Route path="nha-cung-cap" element={<Navigate to="/admin/suppliers" replace />} />

        <Route path="inventory-imports" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <InventoryImportPage />
          </ProtectedRoute>
        } />
        <Route path="phieu-nhap" element={<Navigate to="/admin/inventory-imports" replace />} />

        <Route path="orders" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <OrderPage />
          </ProtectedRoute>
        } />
        <Route path="don-hang" element={<Navigate to="/admin/orders" replace />} />

        <Route path="deliveries" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <DeliveryPage />
          </ProtectedRoute>
        } />
        <Route path="giao-hang" element={<Navigate to="/admin/deliveries" replace />} />

        <Route path="promotions" element={
          <ProtectedRoute allowedRoles={['QUAN_LY', 'NHAN_VIEN_CUA_HANG']}>
            <PromotionPage />
          </ProtectedRoute>
        } />
        <Route path="khuyen-mai" element={<Navigate to="/admin/promotions" replace />} />

        {/* 4. Quản lý hệ thống */}
        <Route path="users" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <UserManagementPage />
          </ProtectedRoute>
        } />
        <Route path="tai-khoan" element={<Navigate to="/admin/users" replace />} />

        <Route path="staff" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <StaffManagementPage />
          </ProtectedRoute>
        } />
        <Route path="nhan-vien" element={<Navigate to="/admin/staff" replace />} />

        <Route path="vets" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <VetManagementPage />
          </ProtectedRoute>
        } />
        <Route path="bac-si-thu-y" element={<Navigate to="/admin/vets" replace />} />

        <Route path="donations" element={
          <ProtectedRoute allowedRoles={['QUAN_LY']}>
            <DonationManagementPage />
          </ProtectedRoute>
        } />
        <Route path="don-ung-ho" element={<Navigate to="/admin/donations" replace />} />

        <Route path="reports" element={
          <ProtectedRoute allowedRoles={['QUAN_LY']}>
            <AnalyticsReportPage />
          </ProtectedRoute>
        } />
        <Route path="thong-ke" element={<Navigate to="/admin/reports" replace />} />

        {/* Fallback */}
        <Route path="*" element={<AdminDefaultRedirect />} />
      </Route>

      {/* Public routes */}
      <Route path="/*" element={<PublicLayout />} />
    </Routes>
  );
}
