import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/XacThucContext';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import './admin-zenith.css';

export default function AdminLayout() {
  const { currentUser, isStaff, authLoading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#fcfcfc] flex flex-col items-center justify-center gap-3 text-zinc-500">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
        <p className="text-sm font-medium">Đang xác thực phiên đăng nhập...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!isStaff) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="admin-zenith min-h-screen flex flex-col font-sans antialiased">
      <AdminSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'pl-[72px]' : 'pl-64'
        }`}
      >
        <AdminHeader onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-7 max-w-[1360px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
