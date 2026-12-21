import React, { useEffect, useRef, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useAuth } from '../../contexts/XacThucContext';

let googleScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error('Không thể tải Google Identity Services')));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Không thể tải Google Identity Services'));
      document.head.appendChild(script);
    });
  }
  return googleScriptPromise;
}

export default function GoogleSignInButton({
  text = 'continue_with',
  onSuccess,
  onError,
  disabled = false,
}) {
  const { loginWithGoogle } = useAuth();
  const buttonContainerRef = useRef(null);
  const [clientId, setClientId] = useState(() => (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim());
  const [configLoading, setConfigLoading] = useState(!import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [submitting, setSubmitting] = useState(false);
  const [scriptError, setScriptError] = useState('');

  useEffect(() => {
    let active = true;
    const resolveConfig = async () => {
      const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
      try {
        const res = await apiClient.getGoogleAuthConfig();
        if (!active) return;
        const backendClientId = (res?.data?.clientId || '').trim();
        if (backendClientId) {
          setClientId(backendClientId);
        } else if (envClientId) {
          setClientId(envClientId);
        }
      } catch {
        if (active && envClientId) setClientId(envClientId);
      } finally {
        if (active) setConfigLoading(false);
      }
    };
    resolveConfig();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!clientId || configLoading || disabled) return;
    let cancelled = false;

    const initGoogleButton = async () => {
      try {
        await loadGoogleIdentityScript();
        if (cancelled || !window.google?.accounts?.id || !buttonContainerRef.current) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              if (onError) onError('Không nhận được mã xác thực từ Google. Vui lòng thử lại.');
              return;
            }
            setSubmitting(true);
            try {
              const res = await loginWithGoogle(response.credential);
              if (res.success && res.data) {
                if (onSuccess) onSuccess(res.data);
              } else {
                if (onError) onError(res.message || 'Đăng nhập bằng Google thất bại.');
              }
            } catch (err) {
              if (onError) onError(err.message || 'Lỗi khi xác thực với máy chủ.');
            } finally {
              setSubmitting(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        buttonContainerRef.current.innerHTML = '';
        const containerWidth = Math.min(Math.max(buttonContainerRef.current.offsetWidth || 360, 260), 420);
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          shape: 'pill',
          locale: 'vi',
          width: containerWidth,
        });
      } catch (err) {
        if (!cancelled) {
          setScriptError('Không thể tải nút đăng nhập Google. Vui lòng kiểm tra kết nối mạng.');
        }
      }
    };

    initGoogleButton();
    return () => { cancelled = true; };
  }, [clientId, configLoading, disabled, text, loginWithGoogle, onSuccess, onError]);

  if (configLoading) {
    return (
      <div className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-xs font-medium flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
        Đang tải xác thực Google...
      </div>
    );
  }

  if (!clientId) {
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          disabled
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 font-semibold text-sm flex items-center justify-center gap-2.5 cursor-not-allowed"
          title="Cần cấu hình GOOGLE_CLIENT_ID ở Backend hoặc VITE_GOOGLE_CLIENT_ID ở Frontend"
        >
          <svg className="w-4 h-4 opacity-60" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Tiếp tục với Google (chưa cấu hình Client ID)
        </button>
        <p className="text-[11px] text-slate-400 text-center">
          Quản trị viên cần thiết lập biến <code className="font-mono text-slate-500">GOOGLE_CLIENT_ID</code> để kích hoạt Google OAuth 2.0.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {submitting ? (
        <div className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm font-semibold flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Đang xác minh tài khoản Google...
        </div>
      ) : (
        <div
          ref={buttonContainerRef}
          className={`w-full flex justify-center min-h-[42px] ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        />
      )}
      {scriptError && (
        <p className="mt-1.5 text-xs text-red-600 flex items-center justify-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {scriptError}
        </p>
      )}
    </div>
  );
}
