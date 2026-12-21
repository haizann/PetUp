import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth, ROLE_LABELS, ROLES } from '../../contexts/XacThucContext';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import {
  LayoutDashboard,
  PawPrint,
  Megaphone,
  ClipboardList,
  HeartHandshake,
  CalendarHeart,
  Syringe,
  Package,
  Layers,
  Truck,
  Boxes,
  ShoppingCart,
  Users,
  UserCheck,
  Award,
  Heart,
  BarChart3,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  HelpCircle,
  Warehouse,
  Tag,
  Building2,
  UserCircle2,
  MessageSquare,
  Mail
} from 'lucide-react';

const MENU_GROUPS = [
  {
    groupTitle: 'Tổng quan',
    allowedRoles: [ROLES.QUAN_LY],
    items: [
      { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [ROLES.QUAN_LY] },
      { path: '/admin/reports', label: 'Thống kê & báo cáo', icon: BarChart3, roles: [ROLES.QUAN_LY] }
    ]
  },
  {
    groupTitle: 'Cứu trợ & Nhận nuôi',
    allowedRoles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO, ROLES.BAC_SI_THU_Y],
    items: [
      { path: '/admin/pets', label: 'Quản lý thú cưng', icon: PawPrint, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO, ROLES.BAC_SI_THU_Y] },
      { path: '/admin/vaccines', label: 'Quản lý vắc xin', icon: Syringe, roles: [ROLES.BAC_SI_THU_Y] },
      { path: '/admin/adoption-posts', label: 'Bài đăng nhận nuôi', icon: Megaphone, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO] },
      { path: '/admin/survey-questions', label: 'Câu hỏi khảo sát', icon: HelpCircle, roles: [ROLES.QUAN_LY] },
      { path: '/admin/adoptions', label: 'Đơn đăng ký nhận nuôi', icon: ClipboardList, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO] },
      { path: '/admin/handovers', label: 'Bàn giao thú cưng', icon: HeartHandshake, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO] },
      { path: '/admin/post-adoption-reports', label: 'Báo cáo sau nhận nuôi', icon: CalendarHeart, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO] },
      { path: '/admin/donations', label: 'Quản lý quyên góp', icon: Heart, roles: [ROLES.QUAN_LY] }
    ]
  },
  {
    groupTitle: 'Cửa hàng & Kho hàng',
    allowedRoles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG],
    items: [
      { path: '/admin/categories', label: 'Danh mục sản phẩm', icon: Layers, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/products', label: 'Quản lý sản phẩm', icon: Package, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/suppliers', label: 'Nhà cung cấp', icon: Building2, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/inventory-imports', label: 'Phiếu nhập kho', icon: Boxes, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/warehouse', label: 'Quản lý kho hàng', icon: Warehouse, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/promotions', label: 'Quản lý khuyến mãi', icon: Tag, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/orders', label: 'Quản lý đơn hàng', icon: ShoppingCart, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] },
      { path: '/admin/deliveries', label: 'Quản lý giao hàng', icon: Truck, roles: [ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUA_HANG] }
    ]
  },
  {
    groupTitle: 'Tài khoản & Nhân sự',
    allowedRoles: [ROLES.ADMIN],
    items: [
      { path: '/admin/users', label: 'Quản lý người dùng', icon: Users, roles: [ROLES.ADMIN] },
      { path: '/admin/staff', label: 'Quản lý nhân viên', icon: UserCheck, roles: [ROLES.ADMIN] },
      { path: '/admin/vets', label: 'Bác sĩ thú y', icon: Award, roles: [ROLES.ADMIN] }
    ]
  },
  {
    groupTitle: 'Hỗ trợ khách hàng',
    allowedRoles: [ROLES.ADMIN, ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO, ROLES.NHAN_VIEN_CUA_HANG, ROLES.BAC_SI_THU_Y],
    items: [
      {
        path: '/admin/chat',
        label: 'Chat trực tuyến',
        icon: MessageSquare,
        roles: [ROLES.ADMIN, ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO, ROLES.NHAN_VIEN_CUA_HANG, ROLES.BAC_SI_THU_Y]
      },
      {
        path: '/admin/contacts',
        label: 'Lời nhắn liên hệ',
        icon: Mail,
        roles: [ROLES.ADMIN, ROLES.QUAN_LY, ROLES.NHAN_VIEN_CUU_TRO, ROLES.NHAN_VIEN_CUA_HANG]
      }
    ]
  }
];

export default function AdminSidebar({ collapsed, onToggleCollapse }) {
  const { currentUser, logout } = useAuth();
  const { sidebarBadges } = useAdminData();
  const navigate = useNavigate();

  const userRole = currentUser?.vaiTro || '';
  const roleLabel = ROLE_LABELS[userRole] || userRole;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 bg-[#fafafa] text-zinc-700 z-40 transition-all duration-200 flex flex-col border-r border-zinc-200/90 ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-14 flex items-center justify-between px-3.5 border-b border-zinc-200/80">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white flex-shrink-0">
            <PawPrint className="w-4 h-4" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-semibold text-sm tracking-tight text-zinc-950 truncate">
                PetUp
              </span>
              <span className="text-[11px] text-zinc-500 truncate">
                {roleLabel || 'Hệ thống quản trị'}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="text-zinc-400 hover:text-zinc-900 p-1.5 rounded-md hover:bg-zinc-200/60 transition"
          title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {filterMenuGroups(MENU_GROUPS, userRole).map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium text-zinc-400 tracking-wide">
                {group.groupTitle}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const IconComponent = item.icon;
                const badge = sidebarBadges?.[item.path];
                const badgeCount = Number(badge?.count || 0);
                const badgeLabel = badgeCount > 99 ? '99+' : String(badgeCount);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `relative flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                        isActive
                          ? 'bg-zinc-900 text-white font-medium shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                          : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/60 font-normal'
                      } ${collapsed ? 'justify-center px-0' : ''}`
                    }
                    title={
                      collapsed
                        ? (badgeCount > 0 ? `${item.label} — ${badge?.title || `${badgeCount} yêu cầu`}` : item.label)
                        : (badgeCount > 0 ? badge?.title : undefined)
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <IconComponent
                          className={`w-4 h-4 flex-shrink-0 ${
                            isActive ? 'text-white' : 'text-zinc-500'
                          }`}
                        />
                        {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                        {badgeCount > 0 && (
                          <span
                            className={
                              collapsed
                                ? 'absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold inline-flex items-center justify-center ring-2 ring-[#fafafa]'
                                : `min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center flex-shrink-0 ${
                                    isActive
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-rose-600 text-white'
                                  }`
                            }
                          >
                            {badgeLabel}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer: Account & Logout */}
      <div className="p-2.5 border-t border-zinc-200/80 space-y-1">
        <NavLink
          to="/admin/profile"
          className={({ isActive }) =>
            `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
              isActive
                ? 'bg-zinc-900 text-white font-medium'
                : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/60'
            } ${collapsed ? 'justify-center px-0' : ''}`
          }
          title="Thông tin cá nhân"
        >
          <UserCircle2 className="w-4 h-4 flex-shrink-0" />
          {!collapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate font-medium">
                {currentUser?.hoTen || currentUser?.tenDangNhap || 'Tài khoản'}
              </div>
              <div className="text-[11px] opacity-65 truncate">
                {currentUser?.email || 'Hồ sơ cá nhân'}
              </div>
            </div>
          )}
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-zinc-500 hover:text-rose-600 hover:bg-rose-50 transition-colors ${
            collapsed ? 'justify-center px-0' : ''
          }`}
          title="Đăng xuất khỏi hệ thống"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Đăng xuất</span>}
        </button>
      </div>
    </aside>
  );
}

function filterMenuGroups(groups, role) {
  return groups
    .filter((g) => !g.allowedRoles || g.allowedRoles.includes(role))
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.roles || item.roles.includes(role))
    }))
    .filter((g) => g.items.length > 0);
}
