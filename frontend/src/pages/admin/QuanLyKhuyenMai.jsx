import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Tag,
  Percent,
  Edit2,
  XCircle,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatCard,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState,
  LoadingSpinner,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=600&auto=format&fit=crop&q=80';

export default function QuanLyKhuyenMai() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const canManagePromotions = ['ADMIN', 'QUAN_LY'].includes(currentUser?.vaiTro);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [viewMode, setViewMode] = useState('PROMOTED');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [productsList, setProductsList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const [categoryOptions, setCategoryOptions] = useState([]);
  const [modalProducts, setModalProducts] = useState([]);
  const [promotedCount, setPromotedCount] = useState(0);
  const [maxDiscount, setMaxDiscount] = useState(0);
  const [totalProductsCount, setTotalProductsCount] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(10);
  const [stopConfirmProduct, setStopConfirmProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const calcDiscountedPrice = (giaBan, pct) => {
    const base = Number(giaBan) || 0;
    const p = Math.min(100, Math.max(0, Number(pct) || 0));
    return Math.round(base - (base * p) / 100);
  };

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await apiClient.getCategories();
        if (res.success && res.data) {
          setCategoryOptions(res.data);
        }
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    loadCategories();
  }, []);

  // Load all products for modal dropdown & stats calculation
  const loadModalProducts = useCallback(async () => {
    try {
      const res = await apiClient.getProducts();
      if (res.success && Array.isArray(res.data)) {
        setModalProducts(res.data);
        const promoted = res.data.filter(p => Number(p.phanTramGiam) > 0);
        setPromotedCount(promoted.length);
        setTotalProductsCount(res.data.length);
        if (promoted.length > 0) {
          const maxD = Math.max(...promoted.map(p => Number(p.phanTramGiam) || 0));
          setMaxDiscount(maxD);
        } else {
          setMaxDiscount(0);
        }
      }
    } catch (err) {
      console.error('Failed to load modal products', err);
    }
  }, []);

  useEffect(() => {
    loadModalProducts();
  }, [loadModalProducts]);

  // Fetch paginated & filtered products from Backend
  const fetchPromotions = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterProductsAdmin({
        keyword: searchTerm.trim() || undefined,
        danhMucId: filterCategory !== 'ALL' ? filterCategory : undefined,
        dangGiamGia: viewMode === 'PROMOTED' ? true : undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        setProductsList(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setProductsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (err) {
      if (!silent) {
        setProductsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterCategory, viewMode, currentPage, pageSize]);

  useEffect(() => {
    fetchPromotions();
  }, [fetchPromotions]);

  useRealtimeSync(['products', 'categories'], () => {
    loadModalProducts();
    fetchPromotions({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterCategory('ALL');
    setViewMode('PROMOTED');
    setCurrentPage(1);
  };

  const handleOpenAddPromotion = () => {
    if (!canManagePromotions) {
      showToast('Chỉ Quản lý và Admin mới có quyền thiết lập khuyến mãi!', 'warning');
      return;
    }
    const nonPromoted = modalProducts.find(p => Number(p.phanTramGiam || 0) === 0) || modalProducts[0];
    setSelectedProdId(nonPromoted?.id || '');
    setDiscountPercent(nonPromoted?.phanTramGiam > 0 ? nonPromoted.phanTramGiam : 15);
    setIsModalOpen(true);
  };

  const handleOpenEditPromotion = (product) => {
    if (!canManagePromotions) {
      showToast('Chỉ Quản lý và Admin mới có quyền chỉnh sửa khuyến mãi!', 'warning');
      return;
    }
    setSelectedProdId(product.id);
    setDiscountPercent(Number(product.phanTramGiam) || 10);
    setIsModalOpen(true);
  };

  const handleSubmitPromotion = async (e) => {
    e.preventDefault();
    const target = modalProducts.find(p => String(p.id) === String(selectedProdId)) || productsList.find(p => String(p.id) === String(selectedProdId));
    if (!target) {
      showToast('Vui lòng chọn sản phẩm!', 'warning');
      return;
    }
    const pct = Number(discountPercent);
    if (Number.isNaN(pct) || pct <= 0 || pct > 100) {
      showToast('Phần trăm giảm giá phải từ 1% đến 100%!', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.updateProduct(target.id, {
        ...target,
        phanTramGiam: pct
      });
      if (res?.success !== false) {
        setIsModalOpen(false);
        showToast(`Đã áp dụng giảm ${pct}% cho "${target.tenSanPham}"!`, 'success');
        fetchPromotions();
        loadModalProducts();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu khuyến mãi'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmStopPromotion = async () => {
    if (!stopConfirmProduct) return;
    setSubmitting(true);
    try {
      const res = await apiClient.updateProduct(stopConfirmProduct.id, {
        ...stopConfirmProduct,
        phanTramGiam: 0
      });
      if (res?.success !== false) {
        showToast(`Đã ngừng khuyến mãi "${stopConfirmProduct.tenSanPham}"!`, 'success');
        setStopConfirmProduct(null);
        fetchPromotions();
        loadModalProducts();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể ngừng khuyến mãi'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedModalProduct = modalProducts.find(p => String(p.id) === String(selectedProdId)) || productsList.find(p => String(p.id) === String(selectedProdId));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Khuyến Mãi"
        icon={Tag}
        actionLabel={canManagePromotions ? 'Thêm khuyến mãi' : undefined}
        onAction={canManagePromotions ? handleOpenAddPromotion : undefined}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Đang khuyến mãi"
          value={`${promotedCount} SP`}
          subtext="Sản phẩm đang giảm giá"
          icon={Sparkles}
          color="rose"
        />
        <StatCard
          title="Mức giảm cao nhất"
          value={`${maxDiscount}%`}
          subtext="Ưu đãi hiện hành"
          icon={Percent}
          color="amber"
        />
        <StatCard
          title="Tổng sản phẩm"
          value={`${totalProductsCount} SP`}
          subtext="Toàn cửa hàng"
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => { setViewMode('PROMOTED'); setCurrentPage(1); }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            viewMode === 'PROMOTED'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Đang giảm giá ({promotedCount})
        </button>
        <button
          type="button"
          onClick={() => { setViewMode('ALL'); setCurrentPage(1); }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            viewMode === 'ALL'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Tất cả sản phẩm ({totalProductsCount})
        </button>
      </div>

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo mã hoặc tên sản phẩm..."
        onReset={handleResetFilter}
      >
        <select
          value={filterCategory}
          onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none"
        >
          <option value="ALL">Tất cả danh mục</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>{c.tenDanhMuc}</option>
          ))}
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner />
      ) : productsList.length === 0 ? (
        <EmptyState
          title="Chưa có sản phẩm khuyến mãi"
          description="Không có sản phẩm phù hợp với bộ lọc"
          actionLabel={canManagePromotions ? 'Thêm khuyến mãi' : undefined}
          onAction={canManagePromotions ? handleOpenAddPromotion : undefined}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã SP</th>
                  <th className="px-4 py-3.5">Sản phẩm</th>
                  <th className="px-4 py-3.5 text-right">Giá gốc</th>
                  <th className="px-4 py-3.5 text-center">Giảm giá</th>
                  <th className="px-4 py-3.5 text-right">Giá sau giảm</th>
                  <th className="px-4 py-3.5 text-center">Tồn kho</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {productsList.map((p) => {
                  const pct = Number(p.phanTramGiam) || 0;
                  const finalPrice = calcDiscountedPrice(p.giaBan, pct);
                  const isActivePromo = pct > 0 && p.trangThai === 'DANG_BAN';

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-700 whitespace-nowrap" title={p.id}>
                        {p.maSanPham || `SP-${String(p.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`}
                      </td>
                      <td className="px-4 py-3.5 max-w-[240px]">
                        <div className="flex items-center gap-3">
                          <img
                            src={(p.duongDanAnh || '').split(',')[0]?.trim() || p.hinhAnh || FALLBACK_IMG}
                            alt={p.tenSanPham}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate" title={p.tenSanPham}>
                              {p.tenSanPham}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate" title={p.tenDanhMuc}>
                              {p.tenDanhMuc}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600 font-medium whitespace-nowrap">
                        {formatCurrency(p.giaBan)}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        {pct > 0 ? (
                          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-extrabold">
                            -{pct}%
                          </span>
                        ) : (
                          <span className="text-slate-400">0%</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 text-sm whitespace-nowrap">
                        {formatCurrency(finalPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700 whitespace-nowrap">
                        {p.soLuongTon} {p.donViTinh}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isActivePromo ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                            Đang áp dụng
                          </span>
                        ) : pct > 0 ? (
                          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                            Tạm ngưng
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-medium">
                            Không giảm
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {canManagePromotions ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditPromotion(p)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-semibold inline-flex items-center gap-1 transition"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>{pct > 0 ? 'Sửa' : 'Áp dụng'}</span>
                            </button>
                            {pct > 0 && (
                              <button
                                type="button"
                                onClick={() => setStopConfirmProduct(p)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold inline-flex items-center gap-1 transition"
                                title="Ngừng khuyến mãi"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Ngừng</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Chỉ xem</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalElements}
            pageSize={pageSize}
          />
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Thiết Lập Khuyến Mãi"
        size="md"
      >
        <form onSubmit={handleSubmitPromotion} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Sản phẩm *</label>
              <select
                required
                value={selectedProdId}
                onChange={(e) => setSelectedProdId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              >
                {modalProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.tenSanPham} ({formatCurrency(p.giaBan)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Giảm giá (%) *
              </label>
              <input
                type="number"
                min="1"
                max="100"
                required
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-rose-600"
              />
            </div>
          </div>

          {selectedModalProduct && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-600">Giá gốc:</span>
                <strong>{formatCurrency(selectedModalProduct.giaBan)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Giá vốn:</span>
                <strong>{formatCurrency(selectedModalProduct.giaVon)}</strong>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-1.5 text-sm font-extrabold text-emerald-800">
                <span>Giá sau giảm ({discountPercent || 0}%):</span>
                <span>
                  {formatCurrency(calcDiscountedPrice(selectedModalProduct.giaBan, discountPercent))}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(stopConfirmProduct)}
        onClose={() => setStopConfirmProduct(null)}
        onConfirm={handleConfirmStopPromotion}
        title="Ngừng khuyến mãi"
        message={`Bạn có chắc muốn ngừng khuyến mãi cho sản phẩm "${stopConfirmProduct?.tenSanPham}"?`}
        confirmText="Ngừng khuyến mãi"
        isDanger={true}
      />
    </div>
  );
}
