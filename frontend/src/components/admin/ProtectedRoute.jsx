import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth, ROLE_LABELS, ADMIN_DEFAULT_ROUTES } from '../../contexts/XacThucContext';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, authLoading } = useAuth();
  const navigate = useNavigate();

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-2 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
        <span className="text-sm">Đang kiểm tra quyền truy cập...</span>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.vaiTro)) {
    const roleLabel = ROLE_LABELS[currentUser.vaiTro] || currentUser.vaiTro;
    const defaultRoute = ADMIN_DEFAULT_ROUTES[currentUser.vaiTro] || '/';

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center bg-white rounded-xl shadow-sm border border-slate-200 m-6">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Không Có Quyền Truy Cập</h2>
        <p className="text-slate-600 max-w-md mb-4">
          Tài khoản của bạn có vai trò <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{roleLabel}</span> và không được phép truy cập chức năng này.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => navigate(defaultRoute)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Về trang được phân quyền
          </button>
        </div>
      </div>
    );
  }

  return children;
}
