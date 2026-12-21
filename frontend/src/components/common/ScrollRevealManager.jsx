import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const REVEAL_SELECTORS = [
  // Trang chủ
  '.shelter-strip-heading',
  '.home-centered-heading',
  '.home-pet-card',
  '.leopet-about-media',
  '.leopet-about-copy',
  '.leopet-service-card',
  '.home-shop-tabs',
  '.home-section-more',
  '.leopet-volunteer-media',
  '.leopet-volunteer-copy',
  '.home-story',

  // Nhận nuôi & Hướng dẫn
  '.adopt-v2-toolbar',
  '.adopt-v2-card',
  '.adopt-guide-head',
  '.adopt-guide-req-card',
  '.adopt-guide-step-card',
  '.adoption-detail-story',
  '.adoption-similar',

  // Cửa hàng & Sản phẩm
  '.petup-pcard',
  '.product-related',

  // Giới thiệu, Liên hệ, Quyên góp
  '.public-info-columns',
  '.info-feature-list > div',
  '.public-process-list > div',
  '.contact-card',
  '.contact-form',
  '.donation-money-card',
  '.donation-bank-card',
  '.donation-ledger-card',
  '.donation-purpose-grid article',
  '.about-case-card',
  '.about-stat-card',
  '.about-story-card',

  // Các section chung trên các trang khách hàng (đăng ký nhận nuôi, tài khoản, mua kèm...)
  '.public-content-area section:not(.leopet-hero):not(.home-section):not(.adopt-guide)',

  // Chân trang
  '.public-footer .footer-col'
].join(', ');

const STAGGER_ITEM_MATCH =
  '.home-pet-card, .leopet-service-card, .home-story, .adopt-v2-card, .adopt-guide-req-card, .adopt-guide-step-card, .petup-pcard, .donation-purpose-grid article, .public-process-list > div, .info-feature-list > div, .about-case-card, .about-stat-card, .footer-col';

function shouldSkipElement(el) {
  if (!el || el.nodeType !== 1) return true;
  if (el.closest('[role="dialog"], .fixed, .modal-backdrop, .drawer-backdrop, .petup-chat-panel')) {
    return true;
  }
  const cls = typeof el.className === 'string' ? el.className : '';
  if (cls.includes('sticky')) return true;
  // Không bọc transform lên phần tử cha của khối sticky để tránh mất sticky
  if (el.querySelector('[class*="sticky"]')) return true;
  return false;
}

export default function ScrollRevealManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const container = document.querySelector('.public-layout');
    if (!container) return undefined;

    const observedSet = new WeakSet();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
            entry.target.classList.add('sr-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.04,
        rootMargin: '0px 0px -28px 0px'
      }
    );

    const registerElements = () => {
      const nodes = container.querySelectorAll(REVEAL_SELECTORS);
      const viewportH = window.innerHeight || 800;

      nodes.forEach((el) => {
        if (observedSet.has(el) || shouldSkipElement(el)) return;
        observedSet.add(el);

        // Nếu phần tử đã nằm gọn trong vùng nhìn thấy ban đầu → hiển thị ngay, chỉ animate phần bên dưới
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportH * 0.92 && rect.bottom > 0) {
          el.classList.add('sr-item', 'sr-visible');
          return;
        }

        // Tạo độ trễ nối tiếp nhẹ (stagger) cho các thẻ nằm cùng hàng lưới
        if (el.matches(STAGGER_ITEM_MATCH) && el.parentElement) {
          const siblings = Array.from(el.parentElement.children);
          const idx = siblings.indexOf(el);
          if (idx >= 0) {
            el.style.setProperty('--sr-delay', `${(idx % 4) * 70}ms`);
          }
        }

        el.classList.add('sr-item');
        observer.observe(el);
      });
    };

    // Quét ban đầu ngay sau khi render route mới
    const rafId = requestAnimationFrame(registerElements);

    // Tự động bắt thêm các thẻ vừa tải xong từ API (thú cưng, sản phẩm, quyên góp...)
    let scanTimer = null;
    const mutationObserver = new MutationObserver(() => {
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = setTimeout(registerElements, 60);
    });
    mutationObserver.observe(container, { childList: true, subtree: true });

    // An toàn khi cuộn nhanh: luôn đảm bảo mọi phần tử đã cuộn qua đều hiện rõ
    const onScrollSafety = () => {
      const pending = container.querySelectorAll('.sr-item:not(.sr-visible)');
      if (!pending.length) return;
      const vh = window.innerHeight || 800;
      pending.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.96) {
          el.classList.add('sr-visible');
          observer.unobserve(el);
        }
      });
    };
    window.addEventListener('scroll', onScrollSafety, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      if (scanTimer) clearTimeout(scanTimer);
      mutationObserver.disconnect();
      observer.disconnect();
      window.removeEventListener('scroll', onScrollSafety);
    };
  }, [pathname]);

  return null;
}
