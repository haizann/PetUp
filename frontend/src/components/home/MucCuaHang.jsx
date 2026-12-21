import React, { useMemo, useState } from 'react';
import { ArrowRight, PawPrint } from 'lucide-react';
import ProductCard from '../shop/TheSanPham';

export default function MucCuaHang({
  products = [],
  categories = [],
  onNavigate,
  onAddToCart,
  showToast,
  onOpenProductDetail
}) {
  const [activeCatId, setActiveCatId] = useState('ALL');

  const visibleCategories = useMemo(() => {
    const usedIds = new Set(products.map(p => String(p.danhMucId || '')));
    const matched = categories.filter(c => usedIds.has(String(c.id)));
    return (matched.length > 0 ? matched : categories).slice(0, 5);
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    if (activeCatId === 'ALL') return products.slice(0, 8);
    return products.filter(p => String(p.danhMucId) === String(activeCatId)).slice(0, 8);
  }, [products, activeCatId]);

  return (
    <section className="home-section home-shop-section" id="cua-hang">
      <div className="home-shell">
        <div className="home-centered-heading home-shop-heading">
          <div className="leopet-section-badge leopet-section-badge--center">
            <PawPrint size={18} />
          </div>
          <span className="home-eyebrow">PetUp Shop</span>
          <h2>Mua sắm để lan tỏa yêu thương</h2>
          <p>Lợi nhuận từ cửa hàng được dùng để chăm sóc các bé cứu hộ.</p>
        </div>

        {visibleCategories.length > 0 && (
          <div className="home-shop-tabs" role="tablist" aria-label="Danh mục sản phẩm">
            <button
              type="button"
              role="tab"
              aria-selected={activeCatId === 'ALL'}
              className={`home-shop-tab ${activeCatId === 'ALL' ? 'is-active' : ''}`}
              onClick={() => setActiveCatId('ALL')}
            >
              Tất cả
            </button>
            {visibleCategories.map((cat) => (
              <button
                type="button"
                role="tab"
                key={cat.id}
                aria-selected={String(activeCatId) === String(cat.id)}
                className={`home-shop-tab ${String(activeCatId) === String(cat.id) ? 'is-active' : ''}`}
                onClick={() => setActiveCatId(cat.id)}
              >
                {cat.tenDanhMuc}
              </button>
            ))}
          </div>
        )}

        <div className="home-product-grid">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenDetail={onOpenProductDetail}
              onAddToCart={async (item) => {
                const ok = await onAddToCart(item);
                if (ok) {
                  showToast(`Đã thêm "${item.tenSanPham}" vào giỏ hàng!`, 'success');
                }
              }}
            />
          ))}
        </div>

        <div className="home-section-more">
          <button
            type="button"
            className="home-pill-outline"
            onClick={() => onNavigate('shop')}
          >
            Xem tất cả sản phẩm <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
