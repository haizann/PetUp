import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Cat,
  ChevronDown,
  Dog,
  Filter,
  Search,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  PawPrint,
  Tag,
  ToyBrick,
  Utensils,
  X,
  CheckCircle2,
  XCircle,
  RotateCcw
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import ProductCard from '../../components/shop/TheSanPham';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=85';

function categoryIcon(name = '') {
  const value = name.toLowerCase();
  if (value.includes('thức ăn') || value.includes('dinh dưỡng') || value.includes('hạt')) return <Utensils size={22} />;
  if (value.includes('đồ chơi')) return <ToyBrick size={22} />;
  if (value.includes('phụ kiện')) return <Dog size={22} />;
  if (value.includes('vệ sinh') || value.includes('chăm sóc') || value.includes('sữa tắm')) return <Cat size={22} />;
  if (value.includes('sức khỏe') || value.includes('y tế')) return <Stethoscope size={22} />;
  return <PawPrint size={22} />;
}

function getPrimaryImage(duongDanAnh) {
  if (!duongDanAnh) return FALLBACK_IMAGE;
  return String(duongDanAnh).split(',')[0].trim() || FALLBACK_IMAGE;
}

export default function TrangCuaHang({
  categories: initialCategories = [],
  loading = false,
  onAddToCart,
  onOpenCart,
  showToast,
  onOpenProductDetail
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [brandList, setBrandList] = useState([]);

  const [selectedCatId, setSelectedCatId] = useState('ALL');
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // newest | price_asc | price_desc
  const [priceRange, setPriceRange] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL'); // ALL | IN_STOCK | OUT_OF_STOCK
  const [discountOnly, setDiscountOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [pageData, setPageData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const loadShopMeta = useCallback(async () => {
    const [catRes, brandRes] = await Promise.all([
      apiClient.getCategories(),
      apiClient.getDistinctProductBrands()
    ]);
    if (catRes.success && Array.isArray(catRes.data)) {
      setCategories(catRes.data);
    }
    if (brandRes.success && Array.isArray(brandRes.data)) {
      setBrandList(brandRes.data.filter(Boolean));
    }
  }, []);

  // Tải danh mục và thương hiệu từ Backend API
  useEffect(() => {
    loadShopMeta();
  }, [loadShopMeta]);

  const fetchShopProducts = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setProductsLoading(true);
      setProductsError('');
    }

    const params = {
      page: currentPage - 1,
      size: pageSize,
      danhMucId: selectedCatId === 'ALL' ? undefined : selectedCatId,
      thuongHieu: selectedBrand === 'ALL' ? undefined : selectedBrand,
      keyword: searchTerm.trim() || undefined,
      dangGiamGia: discountOnly ? true : undefined,
      conHang:
        stockFilter === 'IN_STOCK'
          ? true
          : stockFilter === 'OUT_OF_STOCK'
            ? false
            : undefined,
      sortBy: sortBy === 'price_asc' || sortBy === 'price_desc' ? 'giaBan' : 'ngayTao',
      sortDirection: sortBy === 'price_asc' ? 'ASC' : 'DESC'
    };

    if (priceRange === 'under_100') {
      params.giaToiDa = 100000;
    } else if (priceRange === '100_300') {
      params.giaToiThieu = 100000;
      params.giaToiDa = 300000;
    } else if (priceRange === 'over_300') {
      params.giaToiThieu = 300000;
    }

    const res = await apiClient.getShopProducts(params);
    if (res.success && res.data) {
      setPageData(res.data);
      setProductsError('');
    } else if (!silent) {
      setProductsError(res.message || 'Không thể tải danh sách sản phẩm từ máy chủ.');
    }
    if (!silent) {
      setProductsLoading(false);
    }
  }, [currentPage, pageSize, selectedCatId, selectedBrand, searchTerm, priceRange, stockFilter, discountOnly, sortBy]);

  // Thực hiện tìm kiếm, lọc, sắp xếp và phân trang hoàn toàn qua API Backend (/api/san-pham/filter)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchShopProducts({ silent: false });
    }, searchTerm ? 300 : 0);

    return () => clearTimeout(timer);
  }, [fetchShopProducts, searchTerm]);

  // Tự động cập nhật ngay khi quản lý thêm/sửa/xóa sản phẩm, danh mục, giá, khuyến mãi hoặc tồn kho
  useRealtimeSync(['products', 'categories', 'inventory', 'orders'], () => {
    loadShopMeta();
    fetchShopProducts({ silent: true });
  });

  // Reset trang về 1 khi bất kỳ điều kiện lọc nào thay đổi
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCatId, selectedBrand, searchTerm, priceRange, stockFilter, discountOnly, sortBy]);

  const productItems = pageData.content || [];

  const handleAddToCartClick = async (product) => {
    const stock = Number(product.soLuongTon) || 0;
    const isAvailable = stock > 0 && product.trangThai === 'DANG_BAN';
    if (!isAvailable) {
      showToast?.(`Sản phẩm "${product.tenSanPham}" hiện đã hết hàng!`, 'warning');
      return;
    }
    const ok = await onAddToCart?.(product, 1);
    if (ok) {
      showToast?.(`Đã thêm "${product.tenSanPham}" vào giỏ hàng!`, 'success');
    }
  };

  const clearFilters = () => {
    setSelectedCatId('ALL');
    setSelectedBrand('ALL');
    setSearchTerm('');
    setPriceRange('ALL');
    setStockFilter('ALL');
    setDiscountOnly(false);
    setSortBy('newest');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedCatId !== 'ALL' ||
    selectedBrand !== 'ALL' ||
    searchTerm.trim() !== '' ||
    priceRange !== 'ALL' ||
    stockFilter !== 'ALL' ||
    discountOnly ||
    sortBy !== 'newest';

  const renderFilters = () => (
    <div className={`shop-filter-panel ${mobileFiltersOpen ? 'is-open' : ''}`}>
      <div className="shop-filter-heading">
        <div><SlidersHorizontal size={17} /><strong>Bộ lọc sản phẩm</strong></div>
        <button type="button" className="shop-filter-close" onClick={() => setMobileFiltersOpen(false)}>
          <X size={18} />
        </button>
      </div>

      {/* Lọc theo Danh mục */}
      <div className="shop-filter-group">
        <span className="shop-filter-label">Danh mục sản phẩm</span>
        <div className="shop-category-list">
          <button
            type="button"
            className={selectedCatId === 'ALL' ? 'active' : ''}
            onClick={() => setSelectedCatId('ALL')}
          >
            Tất cả sản phẩm
          </button>
          {categories.map(category => (
            <button
              type="button"
              key={category.id}
              className={String(selectedCatId) === String(category.id) ? 'active' : ''}
              onClick={() => setSelectedCatId(category.id)}
            >
              <span>{categoryIcon(category.tenDanhMuc)}</span>
              {category.tenDanhMuc}
            </button>
          ))}
        </div>
      </div>

      {/* Lọc theo Thương hiệu */}
      {brandList.length > 0 && (
        <div className="shop-filter-group">
          <span className="shop-filter-label">Thương hiệu</span>
          <select
            className="shop-select"
            value={selectedBrand}
            onChange={event => setSelectedBrand(event.target.value)}
          >
            <option value="ALL">Tất cả thương hiệu</option>
            {brandList.map(brand => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>
        </div>
      )}

      {/* Lọc theo Khoảng giá */}
      <div className="shop-filter-group">
        <span className="shop-filter-label">Khoảng giá</span>
        <select
          className="shop-select"
          value={priceRange}
          onChange={event => setPriceRange(event.target.value)}
        >
          <option value="ALL">Tất cả mức giá</option>
          <option value="under_100">Dưới 100.000 ₫</option>
          <option value="100_300">100.000 ₫ - 300.000 ₫</option>
          <option value="over_300">Trên 300.000 ₫</option>
        </select>
      </div>

      {/* Lọc theo Tình trạng còn hàng */}
      <div className="shop-filter-group">
        <span className="shop-filter-label">Tình trạng tồn kho</span>
        <select
          className="shop-select"
          value={stockFilter}
          onChange={event => setStockFilter(event.target.value)}
        >
          <option value="ALL">Tất cả tình trạng</option>
          <option value="IN_STOCK">Còn hàng</option>
          <option value="OUT_OF_STOCK">Hết hàng</option>
        </select>
      </div>

      {/* Lọc sản phẩm đang giảm giá */}
      <label className="shop-discount-check">
        <input
          type="checkbox"
          checked={discountOnly}
          onChange={event => setDiscountOnly(event.target.checked)}
        />
        <Tag size={15} /> Chỉ xem sản phẩm đang giảm giá
      </label>

      {hasActiveFilters && (
        <button type="button" className="shop-clear-filter flex items-center justify-center gap-1.5" onClick={clearFilters}>
          <RotateCcw size={15} /> Xóa tất cả bộ lọc
        </button>
      )}
    </div>
  );

  return (
    <div className="shop-page-redesign" style={{ background: '#f8f9fa' }}>
      <header
        className="shelter-page-banner"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=1800&q=85)'
        }}
      >
        <div className="shelter-page-banner-overlay" />
        <div className="shelter-page-banner-inner">
          <div className="shelter-page-banner-copy">
            <span className="shelter-hero-eyebrow">PetUp Pet Shop</span>
            <h1>Cửa hàng gây quỹ thú cưng</h1>
            <p>
              Thức ăn dinh dưỡng, phụ kiện và sản phẩm chăm sóc chính hãng — 100% lợi nhuận dành cho quỹ cứu trợ động vật.
            </p>
          </div>
          <button
            type="button"
            className="shelter-btn shelter-btn--gold"
            onClick={onOpenCart}
          >
            <ShoppingCart size={16} /> Giỏ hàng
          </button>
        </div>
      </header>

      <section id="shop-products" className="shop-catalog-section" style={{ paddingTop: '36px' }}>
        <div className="shop-section-heading shop-catalog-heading" style={{ marginBottom: '22px' }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', color: '#1c1e21', fontWeight: 700, margin: 0 }}>Tất cả sản phẩm</h2>
          </div>
          <span className="shop-product-count" style={{ color: '#6c727a', fontSize: '0.88rem' }}>
            {pageData.totalElements || 0} sản phẩm phù hợp
          </span>
        </div>

        <div className="shop-catalog-layout">
          {renderFilters()}

          <div className="shop-results">
            <div className="shop-results-toolbar">
              <div className="shop-search-wrap">
                <Search size={17} />
                <input
                  value={searchTerm}
                  onChange={event => setSearchTerm(event.target.value)}
                  placeholder="Tìm kiếm sản phẩm theo tên, thương hiệu..."
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="p-1 hover:text-slate-600 text-slate-400"
                    onClick={() => setSearchTerm('')}
                    title="Xóa từ khóa"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <button
                type="button"
                className="shop-mobile-filter-button"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <Filter size={16} /> Bộ lọc
              </button>

              <label className="shop-sort-wrap">
                <span>Sắp xếp:</span>
                <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
                  <option value="newest">Sản phẩm mới nhất</option>
                  <option value="price_asc">Giá tăng dần</option>
                  <option value="price_desc">Giá giảm dần</option>
                </select>
                <ChevronDown size={15} />
              </label>
            </div>

            {loading || productsLoading ? (
              <div className="shop-state-card">
                <div className="shop-spinner" />
                <p>Đang tải sản phẩm...</p>
              </div>
            ) : productsError ? (
              <div className="shop-state-card">
                <h3>{productsError}</h3>
                <button type="button" onClick={() => setCurrentPage(1)}>Thử lại</button>
              </div>
            ) : productItems.length === 0 ? (
              <div className="shop-state-card">
                <span><ShoppingBag size={40} /></span>
                <h3>Không tìm thấy sản phẩm phù hợp</h3>
                <p>Hãy thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc của bạn.</p>
                <button type="button" onClick={clearFilters}>Xóa tất cả bộ lọc</button>
              </div>
            ) : (
              <div className="shop-product-grid">
                {productItems.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpenDetail={onOpenProductDetail}
                    onAddToCart={handleAddToCartClick}
                  />
                ))}
              </div>
            )}

            {productItems.length > 0 && pageData.totalPages > 1 && (
              <div className="adoption-pagination">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(value => Math.max(1, value - 1))}
                >
                  Trước
                </button>
                {Array.from({ length: pageData.totalPages }, (_, index) => index + 1).map(page => (
                  <button
                    type="button"
                    key={page}
                    className={page === currentPage ? 'active' : ''}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage === pageData.totalPages}
                  onClick={() => setCurrentPage(value => Math.min(pageData.totalPages, value + 1))}
                >
                  Sau
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
