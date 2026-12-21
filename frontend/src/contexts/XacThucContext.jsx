import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiClient } from '../services/dichVuApi';
import { useRealtimeSync } from '../services/dongBoThoiGianThuc';

const AuthContext = createContext(null);

export const ROLES = {
  ADMIN: 'ADMIN',
  QUAN_LY: 'QUAN_LY',
  NHAN_VIEN_CUU_TRO: 'NHAN_VIEN_CUU_TRO',
  BAC_SI_THU_Y: 'BAC_SI_THU_Y',
  NHAN_VIEN_CUA_HANG: 'NHAN_VIEN_CUA_HANG',
  KHACH_HANG: 'KHACH_HANG',
};

export const ROLE_LABELS = {
  ADMIN: 'Quản Trị Viên (Admin)',
  QUAN_LY: 'Ban Quản Lý',
  NHAN_VIEN_CUU_TRO: 'Nhân Viên Cứu Trợ',
  BAC_SI_THU_Y: 'Bác Sĩ Thú Y',
  NHAN_VIEN_CUA_HANG: 'Nhân Viên Cửa Hàng',
  KHACH_HANG: 'Khách Hàng',
};

export const ROLE_COLORS = {
  ADMIN: '#dc2626',
  QUAN_LY: '#d97706',
  NHAN_VIEN_CUU_TRO: '#059669',
  BAC_SI_THU_Y: '#7c3aed',
  NHAN_VIEN_CUA_HANG: '#0284c7',
  KHACH_HANG: '#64748b',
};

// Route mặc định theo vai trò được cấp từ Backend sau khi đăng nhập
export const ADMIN_DEFAULT_ROUTES = {
  ADMIN: '/admin/users',
  QUAN_LY: '/admin/dashboard',
  NHAN_VIEN_CUU_TRO: '/admin/pets',
  BAC_SI_THU_Y: '/admin/pets',
  NHAN_VIEN_CUA_HANG: '/admin/products',
  KHACH_HANG: '/',
};

export function isStaff(user) {
  if (!user) return false;
  return [
    ROLES.ADMIN,
    ROLES.QUAN_LY,
    ROLES.NHAN_VIEN_CUU_TRO,
    ROLES.BAC_SI_THU_Y,
    ROLES.NHAN_VIEN_CUA_HANG,
  ].includes(user.vaiTro);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    if (!apiClient.hasStoredSession()) {
      return null;
    }
    return apiClient.getCurrentUser();
  });

  const [authLoading, setAuthLoading] = useState(() => apiClient.hasStoredSession());

  // Xác thực lại phiên đăng nhập với Backend khi khởi động ứng dụng
  useEffect(() => {
    localStorage.removeItem('petup_admin_role');
    localStorage.removeItem('petup_user');

    let active = true;
    const verifySession = async () => {
      if (!apiClient.hasStoredSession()) {
        if (active) {
          setCurrentUser(null);
          setAuthLoading(false);
        }
        return;
      }

      try {
        const res = await apiClient.getProfile();
        if (!active) return;
        if (res.success && res.data) {
          setCurrentUser(res.data);
        } else {
          setCurrentUser(null);
        }
      } catch {
        if (active) setCurrentUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    verifySession();

    const handleSessionExpired = () => {
      if (active) {
        setCurrentUser(null);
      }
    };

    window.addEventListener('petup:auth-expired', handleSessionExpired);
    return () => {
      active = false;
      window.removeEventListener('petup:auth-expired', handleSessionExpired);
    };
  }, []);

  const login = useCallback(async (identifier, matKhau) => {
    const res = await apiClient.login(identifier, matKhau);
    if (res.success && res.data) {
      setCurrentUser(res.data);
    }
    return res;
  }, []);

  const register = useCallback(async (userData) => {
    const res = await apiClient.register(userData);
    if (res.success && res.data) {
      setCurrentUser(res.data);
    }
    return res;
  }, []);

  const loginWithGoogle = useCallback(async (idToken) => {
    const res = await apiClient.loginWithGoogle(idToken);
    if (res.success && res.data) {
      setCurrentUser(res.data);
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    await apiClient.logout();
    setCurrentUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!apiClient.hasStoredSession()) return null;
    try {
      const res = await apiClient.getProfile();
      if (res.success && res.data) {
        setCurrentUser(res.data);
        return res.data;
      }
    } catch {
      // ignore silent sync error
    }
    return null;
  }, []);

  useRealtimeSync(['users'], () => {
    refreshProfile();
  }, { enabled: Boolean(currentUser) });

  const updateUser = useCallback((userData) => {
    setCurrentUser(userData);
  }, []);

  return (
    <AuthContext.Provider value={{
      currentUser,
      authLoading,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshProfile,
      updateUser,
      isStaff: isStaff(currentUser),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
