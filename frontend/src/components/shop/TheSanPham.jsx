import React from 'react';
import { Eye, ShoppingCart } from 'lucide-react';
import './the-san-pham.css';

const FALLBACK_PRODUCT_IMG =
  'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80';

function getPrimaryImage(duongDanAnh) {
  if (!duongDanAnh) return FALLBACK_PRODUCT_IMG;
  return String(duongDanAnh).split(',')[0].trim() || FALLBACK_PRODUCT_IMG;
}

export default function TheSanPham({ product, onOpenDetail, onAddToCart }) {
  const giaGoc = Number(product.giaBan) || 0;
  const phanTramGiam = Number(product.phanTramGiam) || 0;
  const giaSauGiam =
    product.giaSauGiam !== undefined && product.giaSauGiam !== null
      ? Number(product.giaSauGiam)
      : phanTramGiam > 0
        ? Math.round(giaGoc * (1 - phanTramGiam / 100))
        : giaGoc;

  const hasStockField = product.soLuongTon !== undefined && product.soLuongTon !== null;
  const isAvailable = hasStockField
    ? Number(product.soLuongTon) > 0 && (!product.trangThai || product.trangThai === 'DANG_BAN')
    : true;

  const brand = typeof product.thuongHieu === 'string' ? product.thuongHieu.trim() : '';

  const handleDetail = (e) => {
    e?.stopPropagation();
    onOpenDetail?.(product);
  };

  const handleAdd = (e) => {
    e?.stopPropagation();
    if (!isAvailable) return;
    onAddToCart?.(product);
  };

  return (
    <article className="petup-pcard group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-all duration-200 hover:border-[#bfeae4] hover:shadow-md">
      <div
        className="petup-pcard-media relative aspect-square w-full cursor-pointer overflow-hidden bg-slate-50"
        onClick={handleDetail}
      >
        <img
          src={getPrimaryImage(product.duongDanAnh)}
          alt={product.tenSanPham}
          loading="lazy"
          className={`petup-pcard-img h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06] ${isAvailable ? '' : 'opacity-60'}`}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_PRODUCT_IMG;
          }}
        />

        {/* Lớp phủ và 2 icon thao tác hiện lên khi di chuột vào */}
        <div className="petup-pcard-overlay absolute inset-0 flex items-center justify-center gap-2.5 bg-[#082b49]/25 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            onClick={handleDetail}
            title="Xem chi tiết sản phẩm"
            aria-label="Xem chi tiết sản phẩm"
            className="petup-pcard-quick-btn inline-flex h-10 w-10 translate-y-2 items-center justify-center rounded-lg bg-white text-[#082b49] shadow-sm transition-all duration-200 hover:bg-[#2ba597] hover:text-white group-hover:translate-y-0 group-focus-within:translate-y-0"
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={handleAdd}
            title={isAvailable ? 'Thêm vào giỏ hàng' : 'Sản phẩm đã hết hàng'}
            aria-label={isAvailable ? 'Thêm vào giỏ hàng' : 'Sản phẩm đã hết hàng'}
            className="petup-pcard-quick-btn inline-flex h-10 w-10 translate-y-2 items-center justify-center rounded-lg bg-white text-[#082b49] shadow-sm transition-all duration-200 hover:bg-[#2ba597] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-[#082b49] group-hover:translate-y-0 group-focus-within:translate-y-0"
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>

        {phanTramGiam > 0 && (
          <span className="absolute left-2 top-2 z-10 rounded-md bg-[#fff0ec] px-2 py-0.5 text-xs font-semibold text-[#ff5e3a]">
            -{phanTramGiam}%
          </span>
        )}

        {!isAvailable && (
          <span className="absolute right-2 top-2 z-10 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
            Hết hàng
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-xs text-slate-500" title={brand || undefined}>
          {brand || '—'}
        </p>
        <h3
          className="mt-1 line-clamp-2 min-h-[2.5rem] cursor-pointer text-sm font-semibold leading-5 text-[#082b49] transition-colors [overflow-wrap:anywhere] hover:text-[#2ba597]"
          title={product.tenSanPham}
          onClick={handleDetail}
        >
          {product.tenSanPham}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <strong
              className={`text-base font-bold leading-tight ${phanTramGiam > 0 ? 'text-[#ff5e3a]' : 'text-[#082b49]'}`}
            >
              {giaSauGiam.toLocaleString('vi-VN')}₫
            </strong>
            {phanTramGiam > 0 && (
              <del className="text-xs text-slate-400">{giaGoc.toLocaleString('vi-VN')}₫</del>
            )}
          </div>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={handleAdd}
            title={isAvailable ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
            aria-label={isAvailable ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
            className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-[#bfeae4] bg-[#eaf9f7] text-[#2ba597] transition-colors hover:border-[#2ba597] hover:bg-[#2ba597] hover:text-white disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
