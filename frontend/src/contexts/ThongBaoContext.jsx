import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import './thong-bao.css';

const ToastContext = createContext(null);

const DEFAULT_DURATION = 4200;
const EXIT_DURATION = 200;
const MAX_TOASTS = 5;

const TYPE_ALIASES = {
  success: 'success',
  ok: 'success',
  error: 'error',
  danger: 'error',
  fail: 'error',
  warning: 'warning',
  warn: 'warning',
  info: 'info'
};

function normalizeToastType(type) {
  const key = String(type || 'info').trim().toLowerCase();
  return TYPE_ALIASES[key] || 'info';
}

function normalizeToastMessage(rawMessage, type) {
  let text = String(rawMessage || '').trim();
  if (!text) return '';
  // Loại bỏ emoji mở đầu thừa (vì toast đã có icon vector chuyên nghiệp)
  text = text.replace(/^[\u2705\u274C\u26A0\u2139\uFE0F\uD83C-\uDBFF\uDC00-\uDFFF\s]+/, '').trim();
  // Tránh lặp chữ "Lỗi:" ngay dưới tiêu đề "Không thành công"
  if (type === 'error') {
    text = text.replace(/^Lỗi\s*:\s*/i, '').trim();
    text = text.replace(/^Lỗi kết nối\s*:\s*/i, 'Không thể kết nối máy chủ: ').trim();
  } else if (type === 'success') {
    text = text.replace(/^Thành công\s*:\s*/i, '').trim();
  }
  return text;
}

const TOAST_CONFIG = {
  success: {
    title: 'Thành công',
    Icon: CheckCircle2
  },
  error: {
    title: 'Không thành công',
    Icon: XCircle
  },
  warning: {
    title: 'Lưu ý',
    Icon: AlertTriangle
  },
  info: {
    title: 'Thông báo',
    Icon: Info
  }
};

function ToastItem({ toast, onDismiss }) {
  const { id, message, type, title, duration, closing } = toast;
  const normalizedType = TOAST_CONFIG[type] ? type : 'info';
  const { title: defaultTitle, Icon } = TOAST_CONFIG[normalizedType];

  const remainingRef = useRef(duration);
  const startTimeRef = useRef(Date.now());
  const timerRef = useRef(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback((ms) => {
    clearTimer();
    startTimeRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDismiss(id);
    }, Math.max(120, ms));
  }, [clearTimer, id, onDismiss]);

  useEffect(() => {
    if (closing) {
      clearTimer();
      return undefined;
    }
    startTimer(remainingRef.current);
    return clearTimer;
  }, [closing, startTimer, clearTimer]);

  const handleMouseEnter = () => {
    if (closing) return;
    clearTimer();
    const elapsed = Date.now() - startTimeRef.current;
    remainingRef.current = Math.max(0, remainingRef.current - elapsed);
  };

  const handleMouseLeave = () => {
    if (closing) return;
    startTimer(remainingRef.current);
  };

  return (
    <div
      role={normalizedType === 'error' ? 'alert' : 'status'}
      aria-live={normalizedType === 'error' ? 'assertive' : 'polite'}
      className={`petup-toast petup-toast--${normalizedType}${closing ? ' is-closing' : ''}`}
      style={{ '--toast-duration': `${duration}ms` }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span className="petup-toast-icon" aria-hidden="true">
        <Icon className="w-[18px] h-[18px]" strokeWidth={2.2} />
      </span>

      <div className="petup-toast-body">
        <p className="petup-toast-title">{title || defaultTitle}</p>
        <p className="petup-toast-message">{message}</p>
      </div>

      <button
        type="button"
        className="petup-toast-close"
        onClick={() => onDismiss(id)}
        aria-label="Đóng thông báo"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="petup-toast-progress" aria-hidden="true">
        <div className="petup-toast-progress-bar" />
      </div>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const lastToastRef = useRef({ key: '', time: 0 });

  const dismissToast = useCallback((id) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, closing: true } : t))
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, EXIT_DURATION);
  }, []);

  const showToast = useCallback((message, type = 'info', options = {}) => {
    if (!message) return;
    const normalizedType = normalizeToastType(type);
    const text = normalizeToastMessage(message, normalizedType);
    if (!text) return;

    const now = Date.now();
    const dedupeKey = `${normalizedType}::${text}`;
    if (lastToastRef.current.key === dedupeKey && now - lastToastRef.current.time < 350) {
      return;
    }
    lastToastRef.current = { key: dedupeKey, time: now };

    const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
    const duration = Number(options?.duration) > 0
      ? Number(options.duration)
      : normalizedType === 'error'
        ? 5200
        : DEFAULT_DURATION;

    setToasts((prev) => {
      const next = [
        {
          id,
          message: text,
          type: normalizedType,
          title: options?.title || '',
          duration,
          closing: false
        },
        ...prev
      ];
      return next.slice(0, MAX_TOASTS);
    });
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="petup-toast-viewport" aria-label="Thông báo hệ thống">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
