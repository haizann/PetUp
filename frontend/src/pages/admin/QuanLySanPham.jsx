import React, { useState, useEffect, useCallback } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import ImageUpload from '../../components/common/ImageUpload';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Eye,
  AlertTriangle,
  Info,
  Percent,
  Globe,
  Building2,
  CheckCircle2,
  Ban,
  ZoomIn
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState,
  LoadingSpinner,
  formatCurrency
} from '../../components/admin/shared/AdminShared';
import LightboxXemAnh from '../../components/admin/shared/LightboxXemAnh';

const FALLBACK_PRODUCT_IMG = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=600&auto=format&fit=crop&q=80';

const extractProductImages = (product) => {
  if (!product) return [];
  const urls = [];
  if (Array.isArray(product.hinhAnhs)) {
    product.hinhAnhs.forEach((u) => {
      if (typeof u === 'string' && u.trim() && !urls.includes(u.trim())) {
        urls.push(u.trim());
      }
    });
  }
  if (typeof product.duongDanAnh === 'string' && product.duongDanAnh.trim()) {
    product.duongDanAnh.split(',').forEach((u) => {
      const trimmed = u.trim();
      if (trimmed && !urls.includes(trimmed)) {
        urls.push(trimmed);
      }
    });
  }
  if (typeof product.hinhAnh === 'string' && product.hinhAnh.trim() && !urls.includes(product.hinhAnh.trim())) {
    urls.push(product.hinhAnh.trim());
  }
  return urls;
};

export default function QuanLySanPham() {
  const { suppliers, addProduct, updateProduct, deleteProduct } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const isManagerOrAdmin = ['ADMIN', 'QUAN_LY'].includes(currentUser?.vaiTro);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Backend Data & Options
  const [productsList, setProductsList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);

  // Load dynamic options from backend
  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiClient.getTuyChon('trang-thai-san-pham'),
      apiClient.getCategories()
    ]).then(([statusRes, catRes]) => {
      if (mounted) {
        if (statusRes.success) setStatusOptions(statusRes.data || []);
        if (catRes.success) setCategoryOptions(catRes.data || []);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Fetch products from Backend API
  const fetchProducts = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterProductsAdmin({
        keyword: searchTerm.trim() || undefined,
        danhMucId: filterCategory !== 'ALL' ? filterCategory : undefined,
        trangThai: filterStatus !== 'ALL' ? filterStatus : undefined,
        sapHetHang: onlyLowStock ? true : undefined,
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
    } catch {
      if (!silent) {
        setProductsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterCategory, filterStatus, onlyLowStock, currentPage, pageSize]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useRealtimeSync(['products', 'categories', 'inventory', 'orders'], () => {
    fetchProducts({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterCategory('ALL');
    setFilterStatus('ALL');
    setOnlyLowStock(false);
    setCurrentPage(1);
  };

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState('add'); // 'add' | 'edit'
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  const openLightbox = (images, index = 0, title = '') => {
    const valid = (images || []).filter(Boolean);
    if (valid.length === 0) return;
    setLightbox({
      images: valid,
      index: Math.max(0, Math.min(index, valid.length - 1)),
      title
    });
  };

  const [formData, setFormData] = useState({
    tenSanPham: '',
    danhMucId: '',
    moTa: '',
    xuatXu: '',
    thuongHieu: '',
    donViTinh: '',
    hinhAnh: '',
    giaVon: 0,
    giaBan: '',
    phanTramGiam: 0,
    soLuongTon: 0,
    trangThai: 'DANG_BAN'
  });

  // Tính giá sau giảm động từ giaBan và phanTramGiam (không lưu cột gia_sau_giam trong DB)
  const calcDiscountedPrice = (giaBan, phanTramGiam) => {
    const base = Number(giaBan) || 0;
    const pct = Math.min(100, Math.max(0, Number(phanTramGiam) || 0));
    return Math.round(base - (base * pct) / 100);
  };

  const handleOpenAdd = () => {
    setFormMode('add');
    setSelectedProduct(null);
    setFormData({
      tenSanPham: '',
      danhMucId: categoryOptions[0]?.id || '',
      moTa: '',
      xuatXu: '',
      thuongHieu: '',
      donViTinh: '',
      hinhAnh: '',
      giaVon: 0,
      giaBan: '',
      phanTramGiam: 0,
      soLuongTon: 0,
      trangThai: statusOptions[0]?.code || 'DANG_BAN'
    });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setFormMode('edit');
    setSelectedProduct(product);
    const firstImage = extractProductImages(product)[0] || '';

    setFormData({
      tenSanPham: product.tenSanPham || '',
      danhMucId: product.danhMucId || categoryOptions[0]?.id || '',
      moTa: product.moTa || '',
      xuatXu: product.xuatXu || '',
      thuongHieu: product.thuongHieu || '',
      donViTinh: product.donViTinh || '',
      hinhAnh: firstImage,
      giaVon: Number(product.giaVon) || 0,
      giaBan: Number(product.giaBan) || 0,
      phanTramGiam: Number(product.phanTramGiam) || 0,
      soLuongTon: Number(product.soLuongTon) || 0,
      trangThai: product.trangThai || 'DANG_BAN'
    });
    setIsFormModalOpen(true);
  };

  const handleOpenDetail = (product) => {
    setSelectedProduct(product);
    setIsDetailModalOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.tenSanPham.trim()) {
      showToast('Vui lòng nhập tên sản phẩm!', 'warning');
      return;
    }
    if (!formData.danhMucId) {
      showToast('Vui lòng chọn danh mục sản phẩm!', 'warning');
      return;
    }
    if (Number(formData.giaBan) < 0) {
      showToast('Giá bán không hợp lệ!', 'warning');
      return;
    }
    if (Number(formData.phanTramGiam) < 0 || Number(formData.phanTramGiam) > 100) {
      showToast('Phần trăm giảm giá phải từ 0% đến 100%!', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        tenSanPham: formData.tenSanPham.trim(),
        hinhAnhs: formData.hinhAnh ? [formData.hinhAnh] : [],
        duongDanAnh: formData.hinhAnh || ''
      };

      const res = formMode === 'add'
        ? await addProduct(payload)
        : await updateProduct(selectedProduct.id, payload);

      if (res?.success !== false) {
        setIsFormModalOpen(false);
        showToast(
          formMode === 'add' ? 'Thêm sản phẩm mới thành công!' : 'Cập nhật sản phẩm thành công!',
          'success'
        );
        fetchProducts();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu sản phẩm'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDiscontinue = async (product) => {
    const nextStatus = product.trangThai === 'NGUNG_BAN'
      ? (Number(product.soLuongTon) > 0 ? 'DANG_BAN' : 'HET_HANG')
      : 'NGUNG_BAN';

    try {
      const res = await updateProduct(product.id, {
        ...product,
        trangThai: nextStatus
      });
      if (res?.success !== false) {
        showToast(
          nextStatus === 'NGUNG_BAN'
            ? `Đã chuyển "${product.tenSanPham}" sang trạng thái Ngừng kinh doanh.`
            : `Đã mở kinh doanh lại sản phẩm "${product.tenSanPham}".`,
          'success'
        );
        fetchProducts();
      } else {
        showToast(res?.message || 'Không thể đổi trạng thái kinh doanh', 'error');
      }
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedProduct) return;
    setSubmitting(true);
    try {
      const res = await deleteProduct(selectedProduct.id);
      if (res?.success !== false) {
        setIsDeleteModalOpen(false);
        setSelectedProduct(null);
        showToast('Đã ngừng kinh doanh và xóa mềm sản phẩm thành công!', 'success');
        fetchProducts();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xóa sản phẩm'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý sản phẩm"
        icon={Package}
        actionLabel="Thêm sản phẩm"
        onAction={handleOpenAdd}
      />

      {/* Thanh tìm kiếm & Bộ lọc */}
      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm tên sản phẩm, mã SP, thương hiệu..."
        onReset={handleResetFilter}
      >
        <select
          value={filterCategory}
          onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả danh mục</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>{c.tenDanhMuc}</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả trạng thái</option>
          {statusOptions.map((st) => (
            <option key={st.code} value={st.code}>{st.label}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => { setOnlyLowStock(v => !v); setCurrentPage(1); }}
          className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap transition ${
            onlyLowStock
              ? 'bg-amber-100 text-amber-900 border-amber-300'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          <span>Sắp hết hàng</span>
        </button>
      </SearchFilterBar>

      {/* Bảng danh sách sản phẩm */}
      {loading ? (
        <LoadingSpinner text="Đang tải danh sách sản phẩm..." />
      ) : productsList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy sản phẩm"
          description="Thử thay đổi từ khóa hoặc bộ lọc"
          actionLabel="Thêm sản phẩm"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3 w-16">Ảnh</th>
                  <th className="px-4 py-3 w-28">Mã SP</th>
                  <th className="px-4 py-3 min-w-[200px]">Tên sản phẩm</th>
                  <th className="px-4 py-3 w-40">Danh mục</th>
                  <th className="px-4 py-3 text-right w-28">Giá vốn</th>
                  <th className="px-4 py-3 text-right w-32">Giá bán</th>
                  <th className="px-4 py-3 text-center w-24">Giảm giá</th>
                  <th className="px-4 py-3 text-center w-28">Tồn kho</th>
                  <th className="px-4 py-3 w-32">Trạng thái</th>
                  <th className="px-4 py-3 text-right w-28">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {productsList.map((p) => {
                  const stock = Number(p.soLuongTon) || 0;
                  const isLowStock = stock > 0 && stock < 10;
                  const discount = Number(p.phanTramGiam) || 0;
                  const finalPrice = calcDiscountedPrice(p.giaBan, discount);
                  const statusOpt = statusOptions.find(o => o.code === p.trangThai);
                  const statusLabel = statusOpt?.label || p.trangThai;

                  const productImages = extractProductImages(p);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      {/* 1. Hình ảnh */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="relative w-11 h-11">
                          <img
                            src={productImages[0] || FALLBACK_PRODUCT_IMG}
                            alt={p.tenSanPham}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200"
                          />
                          {productImages.length > 1 && (
                            <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-slate-900/80 text-white text-[9px] font-bold">
                              +{productImages.length - 1}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 2. Mã sản phẩm */}
                      <td className="px-4 py-3 font-mono font-bold text-slate-700 whitespace-nowrap" title={p.id}>
                        {p.maSanPham || `SP-${String(p.id).substring(0, 6).toUpperCase()}`}
                      </td>

                      {/* 3. Tên sản phẩm */}
                      <td className="px-4 py-3 max-w-[240px]">
                        <div className="font-bold text-slate-800 truncate" title={p.tenSanPham}>
                          {p.tenSanPham}
                        </div>
                        {(p.thuongHieu || p.xuatXu) && (
                          <div className="text-[11px] text-slate-400 truncate">
                            {[p.thuongHieu, p.xuatXu].filter(Boolean).join(' • ')}
                          </div>
                        )}
                      </td>

                      {/* 4. Danh mục */}
                      <td className="px-4 py-3 whitespace-nowrap max-w-[160px]">
                        <span
                          className="inline-block max-w-full truncate px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                          title={p.tenDanhMuc}
                        >
                          {p.tenDanhMuc}
                        </span>
                      </td>

                      {/* 5. Giá vốn */}
                      <td className="px-4 py-3 text-right font-semibold text-slate-700 whitespace-nowrap">
                        {formatCurrency(p.giaVon)}
                      </td>

                      {/* 6. Giá bán */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {discount > 0 ? (
                          <div>
                            <div className="font-bold text-emerald-700">{formatCurrency(finalPrice)}</div>
                            <div className="text-[10px] text-slate-400 line-through">{formatCurrency(p.giaBan)}</div>
                          </div>
                        ) : (
                          <div className="font-bold text-emerald-700">{formatCurrency(p.giaBan)}</div>
                        )}
                      </td>

                      {/* 7. Giảm giá */}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {discount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                            -{discount}%
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* 8. Tồn kho */}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                            stock === 0
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : isLowStock
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-50 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {isLowStock && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                          <span>{stock} {p.donViTinh}</span>
                        </span>
                      </td>

                      {/* 9. Trạng thái */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={p.trangThai} label={statusLabel} />
                      </td>

                      {/* 10. Thao tác */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(p)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Chỉnh sửa"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleDiscontinue(p)}
                            className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                            title={p.trangThai === 'NGUNG_BAN' ? 'Mở bán lại' : 'Ngừng bán'}
                          >
                            {p.trangThai === 'NGUNG_BAN' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Ban className="w-4 h-4" />
                            )}
                          </button>
                          {isManagerOrAdmin && (
                            <button
                              type="button"
                              onClick={() => { setSelectedProduct(p); setIsDeleteModalOpen(true); }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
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

      {/* MODAL XEM CHI TIẾT SẢN PHẨM */}
      {selectedProduct && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title="Chi tiết sản phẩm"
          size="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(() => {
                const detailImages = extractProductImages(selectedProduct);
                const mainImage = detailImages[0] || FALLBACK_PRODUCT_IMG;
                const hasRealImages = detailImages.length > 0;
                return (
                  <div className="space-y-2">
                    <div
                      className={`relative group rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 ${hasRealImages ? 'cursor-zoom-in' : ''}`}
                      onClick={() => hasRealImages && openLightbox(detailImages, 0, selectedProduct.tenSanPham)}
                    >
                      <img
                        src={mainImage}
                        alt={selectedProduct.tenSanPham}
                        className="w-full h-56 object-contain bg-white transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      {hasRealImages && (
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                          <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/65 text-white text-xs font-medium transition-opacity">
                            <ZoomIn className="w-3.5 h-3.5" />
                            Xem ảnh lớn
                          </span>
                        </div>
                      )}
                    </div>
                    {detailImages.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {detailImages.map((img, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => openLightbox(detailImages, i, selectedProduct.tenSanPham)}
                            className="relative group w-14 h-14 rounded-xl overflow-hidden border border-slate-200 hover:border-emerald-500 flex-shrink-0 transition cursor-zoom-in"
                            title={`Bấm để xem ảnh ${i + 1}`}
                          >
                            <img
                              src={img}
                              alt={`Ảnh ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 flex items-center justify-center transition-colors">
                              <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                  <span className="font-mono font-bold text-slate-600">
                    {selectedProduct.maSanPham || `SP-${String(selectedProduct.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`}
                  </span>
                  <StatusBadge status={selectedProduct.trangThai} />
                </div>
                <div className="font-bold text-sm text-slate-900 pt-1">{selectedProduct.tenSanPham}</div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Danh mục:</span>
                  <strong className="text-slate-800">{selectedProduct.tenDanhMuc}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Thương hiệu:</span>
                  <strong className="text-slate-800">{selectedProduct.thuongHieu || '—'}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Xuất xứ:</span>
                  <strong className="text-slate-800">{selectedProduct.xuatXu || '—'}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Giá vốn:</span>
                  <strong className="text-slate-800">{formatCurrency(selectedProduct.giaVon)}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Giá bán:</span>
                  <strong className="text-slate-800">{formatCurrency(selectedProduct.giaBan)}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Giảm giá:</span>
                  <strong className="text-rose-600">{selectedProduct.phanTramGiam || 0}%</strong>
                </div>
                <div className="flex justify-between py-1 border-t border-slate-200/70 pt-2">
                  <span className="text-slate-600 font-bold">Giá sau giảm:</span>
                  <strong className="text-sm text-emerald-700">
                    {formatCurrency(calcDiscountedPrice(selectedProduct.giaBan, selectedProduct.phanTramGiam))}
                  </strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Tồn kho:</span>
                  <strong className="text-slate-900">
                    {selectedProduct.soLuongTon} {selectedProduct.donViTinh}
                  </strong>
                </div>
              </div>
            </div>

            {selectedProduct.moTa && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-700 block">Mô tả:</span>
                <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                  {selectedProduct.moTa}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenEdit(selectedProduct);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold"
              >
                Chỉnh sửa
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL THÊM / CHỈNH SỬA SẢN PHẨM */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={formMode === 'add' ? 'Thêm sản phẩm' : 'Chỉnh sửa sản phẩm'}
        size="lg"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tên sản phẩm *</label>
              <input
                type="text"
                required
                value={formData.tenSanPham}
                onChange={(e) => setFormData({ ...formData, tenSanPham: e.target.value })}
                placeholder="Nhập tên sản phẩm..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Danh mục *</label>
              <select
                required
                value={formData.danhMucId}
                onChange={(e) => setFormData({ ...formData, danhMucId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              >
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.tenDanhMuc}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trạng thái *</label>
              <select
                value={formData.trangThai}
                onChange={(e) => setFormData({ ...formData, trangThai: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              >
                {statusOptions.map((st) => (
                  <option key={st.code} value={st.code}>{st.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Thương hiệu</label>
              <input
                type="text"
                list="supplier-options"
                value={formData.thuongHieu}
                onChange={(e) => setFormData({ ...formData, thuongHieu: e.target.value })}
                placeholder="Nhập thương hiệu"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              />
              <datalist id="supplier-options">
                {suppliers.map(s => (
                  <option key={s.id} value={s.tenNhaCungCap} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Xuất xứ</label>
                <input
                  type="text"
                  value={formData.xuatXu}
                  onChange={(e) => setFormData({ ...formData, xuatXu: e.target.value })}
                  placeholder="Nhập xuất xứ"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Đơn vị tính</label>
                <input
                  type="text"
                  value={formData.donViTinh}
                  onChange={(e) => setFormData({ ...formData, donViTinh: e.target.value })}
                  placeholder="Nhập đơn vị tính"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giá bán (₫) *</label>
              <input
                type="number"
                required
                min="0"
                step="1000"
                value={formData.giaBan}
                onChange={(e) => setFormData({ ...formData, giaBan: e.target.value === '' ? '' : Number(e.target.value) })}
                placeholder="Nhập giá bán"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giảm giá (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={formData.phanTramGiam}
                onChange={(e) => setFormData({ ...formData, phanTramGiam: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              />
            </div>

            {/* Khung tóm tắt giá & tồn kho chỉ đọc */}
            <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-slate-500 block">Giá bán:</span>
                <strong className="text-sm text-slate-800">{formatCurrency(formData.giaBan)}</strong>
                {Number(formData.phanTramGiam) > 0 && (
                  <span className="ml-1.5 text-[11px] font-semibold text-rose-600">(-{formData.phanTramGiam}%)</span>
                )}
              </div>
              <div>
                <span className="text-slate-500 block">Giá sau giảm:</span>
                <strong className="text-sm text-emerald-700">
                  {formatCurrency(calcDiscountedPrice(formData.giaBan, formData.phanTramGiam))}
                </strong>
              </div>
              <div className="col-span-2 sm:col-span-1 flex sm:block justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
                <div>
                  <span className="text-slate-500">Giá vốn: </span>
                  <strong className="text-slate-800">{formatCurrency(formData.giaVon)}</strong>
                </div>
                <div className="sm:mt-0.5">
                  <span className="text-slate-500">Tồn kho: </span>
                  <strong className="text-slate-800">{formData.soLuongTon} {formData.donViTinh}</strong>
                </div>
              </div>
            </div>

            {/* Hình ảnh sản phẩm (1 ảnh, tương tự Cập Nhật Thú Cưng) */}
            <div className="sm:col-span-2">
              <ImageUpload
                label="Hình ảnh"
                value={formData.hinhAnh}
                onChange={(val) => setFormData((prev) => ({ ...prev, hinhAnh: val }))}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Mô tả</label>
              <textarea
                rows="3"
                value={formData.moTa}
                onChange={(e) => setFormData({ ...formData, moTa: e.target.value })}
                placeholder="Mô tả sản phẩm..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-4 py-2 bg-slate-100 rounded-xl text-slate-700 font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : formMode === 'add' ? 'Thêm mới' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE MODAL */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa sản phẩm"
        message={`Bạn có chắc chắn muốn xóa sản phẩm "${selectedProduct?.tenSanPham}"?`}
        confirmText="Xóa sản phẩm"
        isDanger={true}
      />

      <LightboxXemAnh
        lightbox={lightbox}
        onChange={(index) => setLightbox((prev) => (prev ? { ...prev, index } : null))}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
