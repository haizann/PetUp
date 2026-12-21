import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function LightboxXemAnh({ lightbox, onChange, onClose }) {
  useEffect(() => {
    if (!lightbox) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (e.key === 'ArrowLeft' && lightbox.images.length > 1) {
        onChange?.((lightbox.index - 1 + lightbox.images.length) % lightbox.images.length);
      } else if (e.key === 'ArrowRight' && lightbox.images.length > 1) {
        onChange?.((lightbox.index + 1) % lightbox.images.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox, onChange, onClose]);

  if (!lightbox || !Array.isArray(lightbox.images) || lightbox.images.length === 0) {
    return null;
  }

  const total = lightbox.images.length;
  const currentIdx = Math.max(0, Math.min(lightbox.index || 0, total - 1));

  return (
    <div
      className="fixed inset-0 !m-0 z-[100] bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl flex items-center justify-between text-white mb-3 gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{lightbox.title || 'Xem ảnh'}</p>
          {total > 1 && (
            <p className="text-xs text-white/70">
              Ảnh {currentIdx + 1} / {total}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition flex-shrink-0"
          title="Đóng (Esc)"
          aria-label="Đóng ảnh"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="relative w-full max-w-5xl flex items-center justify-center flex-1 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={() => onChange?.((currentIdx - 1 + total) % total)}
            className="absolute left-0 sm:left-2 z-10 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 transition"
            title="Ảnh trước"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={lightbox.images[currentIdx]}
          alt={`${lightbox.title || 'Ảnh'} ${currentIdx + 1}`}
          className="max-h-[76vh] max-w-full w-auto h-auto rounded-xl object-contain shadow-2xl select-none"
        />

        {total > 1 && (
          <button
            type="button"
            onClick={() => onChange?.((currentIdx + 1) % total)}
            className="absolute right-0 sm:right-2 z-10 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 transition"
            title="Ảnh tiếp theo"
            aria-label="Ảnh tiếp theo"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {total > 1 && (
        <div
          className="mt-3 flex items-center justify-center gap-2 max-w-full overflow-x-auto py-1"
          onClick={(e) => e.stopPropagation()}
        >
          {lightbox.images.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              onClick={() => onChange?.(idx)}
              className={`w-14 h-14 rounded-lg overflow-hidden border-2 flex-shrink-0 transition ${
                idx === currentIdx
                  ? 'border-emerald-400 ring-2 ring-emerald-400/40 opacity-100'
                  : 'border-white/20 opacity-60 hover:opacity-100'
              }`}
              aria-label={`Xem ảnh ${idx + 1}`}
            >
              <img src={imgUrl} alt={`Thu nhỏ ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
