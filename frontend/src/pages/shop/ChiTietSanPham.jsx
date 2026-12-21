import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingCart,
  Zap,
  CheckCircle2,
  XCircle,
  Globe,
  Building2,
  Layers,
  ShieldCheck,
  Loader2,
  ZoomIn
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { useAuth } from '../../contexts/XacThucContext';
import ProductCard from '../../components/shop/TheSanPham';
import LightboxXemAnh from '../../components/admin/shared/LightboxXemAnh';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=85';

function splitImages(duongDanAnh) {
  if (!duongDanAnh) return [FALLBACK_IMAGE];
  const list = String(duongDanAnh)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  return list.length > 0 ? list : [FALLBACK_IMAGE];
}

export default function ChiTietSanPham({ products = [], onAddToCart, showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [product, setProduct] = useState(() =>
    products.find(item => String(item.id) === String(id)) || null
  );
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightbox, setLightbox] = useState(null);

  const fetchProductDetail = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
      setQuantity(1);
      setActiveImageIdx(0);
    }

    try {
      const res = await apiClient.getProductById(id);
      if (res.success && res.data) {
        const prod = res.data;
        setProduct(prod);
        setError('');
        const nextStock = Math.max(0, Number(prod.soLuongTon) || 0);
        if (silent && nextStock > 0) {
          setQuantity((prev) => Math.min(prev, nextStock));
        }
        if (prod.danhMucId) {
          const relRes = await apiClient.getProductsByCategory(prod.danhMucId);
          if (relRes.success) {
            setRelatedProducts(
              (relRes.data || []).filter(item => String(item.id) !== String(prod.id)).slice(0, 4)
            );
          }
        }
      } else if (!silent) {
        setError(res.message || 'Không tìm thấy thông tin sản phẩm.');
      }
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProductDetail({ silent: false });
  }, [fetchProductDetail]);

  useRealtimeSync(['products', 'categories', 'inventory', 'orders'], () => {
    fetchProductDetail({ silent: true });
  });

  if (loading && !product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Đang tải thông tin chi tiết sản phẩm...</p>
      </div>
    );
  }

  if (!product || error) {
    return (
      <div className="public-empty-page">
        <h2>{error || 'Không tìm thấy sản phẩm'}</h2>
        <button className="home-btn home-btn-primary" onClick={() => navigate('/cua-hang')}>
          Quay lại cửa hàng
        </button>
      </div>
    );
  }

  const gallery = splitImages(product.duongDanAnh);
  const activeImage = gallery[activeImageIdx] || gallery[0] || FALLBACK_IMAGE;

  const giaBan = Number(product.giaBan) || 0;
  const phanTramGiam = Number(product.phanTramGiam) || 0;
  const giaSauGiam =
    product.giaSauGiam !== undefined && product.giaSauGiam !== null
      ? Number(product.giaSauGiam)
      : Math.round(giaBan - (giaBan * phanTramGiam) / 100);

  const maxStock = Math.max(0, Number(product.soLuongTon) || 0);
  const isAvailable = maxStock > 0 && product.trangThai === 'DANG_BAN';

  const handleDecreaseQty = () => {
    setQuantity(prev => Math.max(1, prev - 1));
  };

  const handleIncreaseQty = () => {
    if (!isAvailable) return;
    if (quantity >= maxStock) {
      showToast?.(`Chỉ còn tối đa ${maxStock} ${product.donViTinh || 'sản phẩm'} trong kho!`, 'warning');
      return;
    }
    setQuantity(prev => Math.min(maxStock, prev + 1));
  };

  const handleQtyInputChange = (e) => {
    const val = Number(e.target.value);
    if (Number.isNaN(val) || val < 1) {
      setQuantity(1);
    } else if (val > maxStock) {
      setQuantity(maxStock);
      showToast?.(`Số lượng mua không được vượt quá tồn kho (${maxStock})!`, 'warning');
    } else {
      setQuantity(val);
    }
  };

  const handleAddToCart = async () => {
    if (!isAvailable) {
      showToast?.('Sản phẩm hiện đã hết hàng!', 'warning');
      return;
    }
    if (quantity > maxStock) {
      showToast?.(`Không thể mua vượt quá số lượng tồn kho (${maxStock})!`, 'error');
      return;
    }
    const ok = await onAddToCart(product, quantity);
    if (ok) {
      showToast?.(`Đã thêm "${product.tenSanPham}" vào giỏ hàng!`, 'success');
    }
  };

  const handleBuyNow = () => {
    if (!isAvailable) {
      showToast?.('Sản phẩm hiện đã hết hàng!', 'warning');
      return;
    }
    if (quantity > maxStock) {
      showToast?.(`Không thể mua vượt quá số lượng tồn kho (${maxStock})!`, 'error');
      return;
    }
    if (!currentUser) {
      showToast?.('Vui lòng đăng nhập để tiến hành mua ngay!', 'info');
      navigate('/login');
      return;
    }
    const buyNowItem = {
      id: `buy_now_${product.id}`,
      sanPhamId: product.id,
      tenSanPham: product.tenSanPham,
      duongDanAnh: product.duongDanAnh,
      donViTinh: product.donViTinh || 'Sản phẩm',
      giaBan,
      phanTramGiam,
      giaSauGiam,
      soLuong: quantity,
      soLuongTon: maxStock
    };
    navigate('/thanh-toan', { state: { buyNowItem } });
  };

  return (
    <div className="public-detail-page product-detail-redesign">
      <div className="public-detail-shell">
        <button className="public-back-btn" onClick={() => navigate('/cua-hang')}>
          <ArrowLeft size={17} /> Quay lại Cửa hàng
        </button>

        <div className="product-detail-grid">
          {/* Bộ sưu tập hình ảnh sản phẩm */}
          <div className="product-detail-gallery min-w-0">
            <div
              className="product-detail-image group relative w-full h-[360px] sm:h-[460px] bg-white border border-[#eceef1] rounded-lg p-6 overflow-hidden flex items-center justify-center cursor-zoom-in"
              onClick={() =>
                setLightbox({
                  images: gallery,
                  index: activeImageIdx,
                  title: product.tenSanPham
                })
              }
            >
              <img
                src={activeImage}
                alt={product.tenSanPham}
                className="w-full h-full max-w-full max-h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = FALLBACK_IMAGE;
                }}
              />
              <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/15 flex items-center justify-center transition-colors">
                <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/65 text-white text-xs font-medium transition-opacity">
                  <ZoomIn className="w-3.5 h-3.5" />
                  Xem ảnh lớn
                </span>
              </div>
              {phanTramGiam > 0 && (
                <span className="shop-sale-badge">-{phanTramGiam}%</span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="product-gallery-thumbs">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={idx === activeImageIdx ? 'active' : ''}
                    onClick={() => setActiveImageIdx(idx)}
                  >
                    <img src={imgUrl} alt={`Ảnh ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Thông tin chi tiết sản phẩm */}
          <div className="product-detail-info min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="product-brand inline-flex items-center gap-1">
                <Layers size={14} />
                {product.tenDanhMuc || 'Sản phẩm thú cưng'}
              </span>
              {isAvailable ? (
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                  <CheckCircle2 size={14} />
                  Còn hàng ({maxStock} {product.donViTinh || 'sản phẩm'})
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1">
                  <XCircle size={14} />
                  Hết hàng
                </span>
              )}
            </div>

            <h1
              className="line-clamp-2 [overflow-wrap:anywhere] overflow-hidden text-ellipsis"
              title={product.tenSanPham}
            >
              {product.tenSanPham}
            </h1>

            {/* Giá bán, Phần trăm giảm giá, Giá sau giảm */}
            <div className="p-4 rounded-xl bg-[#f4f9fb] border border-[#e5eef2]">
              <div className="flex flex-wrap items-baseline gap-3">
                <strong className="text-2xl sm:text-3xl font-bold text-[#ff5e3a]">
                  {giaSauGiam.toLocaleString('vi-VN')}₫
                </strong>
                {phanTramGiam > 0 && (
                  <>
                    <del className="text-sm text-slate-400 font-medium">
                      {giaBan.toLocaleString('vi-VN')}₫
                    </del>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fff0ec] text-[#ff5e3a] text-xs font-semibold">
                      -{phanTramGiam}%
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Xuất xứ, Thương hiệu, Đơn vị, Tồn kho */}
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
              <div className="flex items-center gap-2 text-slate-600 min-w-0">
                <Building2 size={15} className="text-emerald-600 flex-shrink-0" />
                <span className="truncate" title={product.thuongHieu?.trim() || '—'}>
                  Thương hiệu: <strong className="text-slate-900">{product.thuongHieu?.trim() || '—'}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 min-w-0">
                <Globe size={15} className="text-emerald-600 flex-shrink-0" />
                <span className="truncate" title={product.xuatXu?.trim() || '—'}>
                  Xuất xứ: <strong className="text-slate-900">{product.xuatXu?.trim() || '—'}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 min-w-0">
                <ShieldCheck size={15} className="text-emerald-600 flex-shrink-0" />
                <span className="truncate" title={product.donViTinh?.trim() || '—'}>
                  Đơn vị: <strong className="text-slate-900">{product.donViTinh?.trim() || '—'}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 min-w-0">
                <span className="truncate">Tồn kho: <strong className="text-emerald-700">{isAvailable ? maxStock : 0}</strong></span>
              </div>
            </div>

            {/* Chọn số lượng + Thêm vào giỏ + Mua ngay */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Số lượng:</span>
                <div className="product-quantity">
                  <button
                    type="button"
                    disabled={!isAvailable || quantity <= 1}
                    onClick={handleDecreaseQty}
                  >
                    <Minus size={15} />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={maxStock || 1}
                    disabled={!isAvailable}
                    value={quantity}
                    onChange={handleQtyInputChange}
                    className="w-12 text-center font-bold text-slate-900 bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!isAvailable || quantity >= maxStock}
                    onClick={handleIncreaseQty}
                  >
                    <Plus size={15} />
                  </button>
                </div>
                <span className="text-xs text-slate-500">
                  {isAvailable ? `Tối đa ${maxStock} ${product.donViTinh || 'sản phẩm'}` : 'Sản phẩm đang tạm hết hàng'}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={handleAddToCart}
                  className={`flex-1 py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition ${
                    isAvailable
                      ? 'border-emerald-600 text-emerald-700 hover:bg-emerald-50'
                      : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <ShoppingCart size={18} />
                  <span>{isAvailable ? 'Thêm vào giỏ hàng' : 'Hết hàng'}</span>
                </button>

                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={handleBuyNow}
                  className={`flex-1 py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition ${
                    isAvailable
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Zap size={18} />
                  <span>Mua ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mô tả chi tiết sản phẩm */}
        <section className="product-info-panel">
          <h2>Mô tả sản phẩm</h2>
          <p className="whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">
            {product.moTa || 'Sản phẩm chính hãng, an toàn và giàu dinh dưỡng cho thú cưng.'}
          </p>
        </section>

        {/* Sản phẩm liên quan */}
        {relatedProducts.length > 0 && (
          <section className="product-related">
            <h2>Sản phẩm liên quan</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {relatedProducts.map(item => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onOpenDetail={(prod) => navigate(`/san-pham/${prod.id}`)}
                  onAddToCart={async (prod) => {
                    const ok = await onAddToCart(prod, 1);
                    if (ok) {
                      showToast?.(`Đã thêm "${prod.tenSanPham}" vào giỏ hàng!`, 'success');
                    }
                  }}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <LightboxXemAnh
        lightbox={lightbox}
        onChange={(index) => {
          setActiveImageIdx(index);
          setLightbox((prev) => (prev ? { ...prev, index } : null));
        }}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
