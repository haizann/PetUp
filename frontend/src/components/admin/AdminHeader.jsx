import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth, ROLE_LABELS, ADMIN_DEFAULT_ROUTES } from '../../contexts/XacThucContext';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import {
  PanelLeft,
  ChevronRight,
  ExternalLink,
  RotateCw
} from 'lucide-react';

const BREADCRUMB_MAP = {
  '/admin': [{ label: 'Tổng quan' }],
  '/admin/dashboard': [{ label: 'Tổng quan' }, { label: 'Dashboard' }],
  '/admin/reports': [{ label: 'Tổng quan' }, { label: 'Thống kê & báo cáo' }],
  '/admin/chat': [{ label: 'Hỗ trợ khách hàng' }, { label: 'Chat trực tuyến' }],
  '/admin/contacts': [{ label: 'Hỗ trợ khách hàng' }, { label: 'Lời nhắn liên hệ' }],
  '/admin/lien-he': [{ label: 'Hỗ trợ khách hàng' }, { label: 'Lời nhắn liên hệ' }],
  '/admin/profile': [{ label: 'Tài khoản' }, { label: 'Thông tin cá nhân' }],
  // Cứu trợ & Nhận nuôi
  '/admin/pets': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Quản lý thú cưng' }],
  '/admin/thu-cung': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Quản lý thú cưng' }],
  '/admin/vaccines': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Quản lý vắc xin' }],
  '/admin/vac-xin': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Quản lý vắc xin' }],
  '/admin/adoption-posts': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Bài đăng nhận nuôi' }],
  '/admin/bai-dang': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Bài đăng nhận nuôi' }],
  '/admin/survey-questions': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Câu hỏi khảo sát' }],
  '/admin/adoptions': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Đơn đăng ký nhận nuôi' }],
  '/admin/ho-so-nhan-nuoi': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Đơn đăng ký nhận nuôi' }],
  '/admin/handovers': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Bàn giao thú cưng' }],
  '/admin/phieu-ban-giao': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Bàn giao thú cưng' }],
  '/admin/post-adoption-reports': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Báo cáo sau nhận nuôi' }],
  '/admin/bao-cao': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Báo cáo sau nhận nuôi' }],
  '/admin/donations': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Quản lý quyên góp' }],
  '/admin/don-ung-ho': [{ label: 'Cứu trợ & Nhận nuôi' }, { label: 'Quản lý quyên góp' }],
  // Cửa hàng & Kho hàng
  '/admin/categories': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Danh mục sản phẩm' }],
  '/admin/danh-muc': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Danh mục sản phẩm' }],
  '/admin/products': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý sản phẩm' }],
  '/admin/san-pham': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý sản phẩm' }],
  '/admin/suppliers': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Nhà cung cấp' }],
  '/admin/inventory-imports': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Phiếu nhập kho' }],
  '/admin/phieu-nhap': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Phiếu nhập kho' }],
  '/admin/warehouse': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý kho hàng' }],
  '/admin/promotions': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý khuyến mãi' }],
  '/admin/orders': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý đơn hàng' }],
  '/admin/don-hang': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý đơn hàng' }],
  '/admin/deliveries': [{ label: 'Cửa hàng & Kho hàng' }, { label: 'Quản lý giao hàng' }],
  // Tài khoản & Nhân sự
  '/admin/users': [{ label: 'Tài khoản & Nhân sự' }, { label: 'Quản lý người dùng' }],
  '/admin/tai-khoan': [{ label: 'Tài khoản & Nhân sự' }, { label: 'Quản lý người dùng' }],
  '/admin/staff': [{ label: 'Tài khoản & Nhân sự' }, { label: 'Quản lý nhân viên' }],
  '/admin/nhan-vien': [{ label: 'Tài khoản & Nhân sự' }, { label: 'Quản lý nhân viên' }],
  '/admin/vets': [{ label: 'Tài khoản & Nhân sự' }, { label: 'Bác sĩ thú y' }],
  '/admin/bac-si-thu-y': [{ label: 'Tài khoản & Nhân sự' }, { label: 'Bác sĩ thú y' }],
};

export default function AdminHeader({ onToggleSidebar }) {
  const { currentUser } = useAuth();
  const { isLoading, refreshData } = useAdminData();
  const location = useLocation();

  const pathname = location.pathname;
  const breadcrumbs = BREADCRUMB_MAP[pathname] || [{ label: 'Quản trị PetUp' }];
  const userRole = currentUser?.vaiTro || '';
  const roleLabel = ROLE_LABELS[userRole] || userRole || 'Nhân viên';
  const homeRoute = ADMIN_DEFAULT_ROUTES[userRole] || '/admin';

  return (
    <header className="h-14 bg-white/85 backdrop-blur-md border-b border-zinc-200/80 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Sidebar trigger + hairline divider + minimal breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition"
          title="Đóng / mở menu"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <span className="hidden sm:block h-4 w-px bg-zinc-200" />

        <nav className="hidden sm:flex items-center gap-1.5 text-[13px] min-w-0">
          <Link
            to={homeRoute}
            className="text-zinc-400 hover:text-zinc-900 transition truncate"
          >
            PetUp
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-300 flex-shrink-0" />
              <span
                className={
                  idx === breadcrumbs.length - 1
                    ? 'font-medium text-zinc-950 truncate'
                    : 'text-zinc-500 truncate'
                }
              >
                {crumb.label}
              </span>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Right: Subtle role tag, Website link, Sync button, Profile avatar */}
      <div className="flex items-center gap-2">
        <span
          className="hidden md:inline-flex items-center px-2.5 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-700"
          title="Vai trò được phân quyền bởi hệ thống"
        >
          {roleLabel}
        </span>

        <Link
          to="/"
          target="_blank"
          className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 transition"
          title="Mở giao diện khách hàng PetUp"
        >
          <span>Website</span>
          <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
        </Link>

        <button
          type="button"
          onClick={() => refreshData()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 disabled:opacity-50 transition"
          title="Đồng bộ và tải lại dữ liệu mới nhất"
        >
          <RotateCw className={`w-3.5 h-3.5 text-zinc-500 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Làm mới</span>
        </button>

        <Link
          to="/admin/profile"
          className="ml-1 flex items-center gap-2 pl-2.5 border-l border-zinc-200 hover:opacity-85 transition"
          title="Xem và cập nhật thông tin cá nhân"
        >
          {currentUser?.anhDaiDien ? (
            <img
              src={currentUser.anhDaiDien}
              alt={currentUser.hoTen || 'Avatar'}
              className="w-7 h-7 rounded-full object-cover ring-1 ring-zinc-200"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-zinc-900 flex items-center justify-center text-white text-xs font-semibold">
              {currentUser?.hoTen?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          )}
          <span className="hidden xl:inline text-xs font-medium text-zinc-800 max-w-[140px] truncate">
            {currentUser?.hoTen || currentUser?.tenDangNhap || 'Tài khoản'}
          </span>
        </Link>
      </div>
    </header>
  );
}
