import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

export function scrollPageToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  if (document.documentElement) {
    document.documentElement.scrollTop = 0;
  }
  if (document.body) {
    document.body.scrollTop = 0;
  }
}

export default function ScrollToTop() {
  const { pathname } = useLocation();
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    scrollPageToTop();
    const rafId = window.requestAnimationFrame(() => {
      scrollPageToTop();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setShowButton(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isAdminRoute = pathname.startsWith('/admin');
  if (!showButton || isAdminRoute) return null;

  return (
    <button
      type="button"
      aria-label="Lên đầu trang"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      style={{
        position: 'fixed',
        right: '22px',
        bottom: '24px',
        zIndex: 45,
        width: '40px',
        height: '40px',
        borderRadius: '50%',
        border: 0,
        background: '#53c9bb',
        color: '#ffffff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        boxShadow: '0 8px 20px rgba(83, 201, 187, 0.34)',
        transition: 'transform 0.2s ease, background-color 0.2s ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#ff5e3a';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#53c9bb';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <ArrowUp size={18} strokeWidth={2.2} />
    </button>
  );
}
