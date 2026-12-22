import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Warehouse,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  DollarSign
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatCard,
  Modal,
  Pagination,
  EmptyState,
  LoadingSpinner,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=600&auto=format&fit=crop&q=80';

export default function QuanLyKhoHang() {
  const { products, imports, orders } = useAdminData();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStockStatus, setFilterStockStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Backend Data State
  const [productsList, setProductsList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState([]);

  // Load category options dynamically
  useEffect(() => {
    let mounted = true;
    apiClient.getCategories().then((res) => {
      if (mounted && res.success) {
        setCategoryOptions(res.data || []);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Fetch products from backend
  const fetchProducts = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterProductsAdmin({
        keyword: searchTerm.trim() || undefined,
        danhMucId: filterCategory !== 'ALL' ? filterCategory : undefined,
        tonKhoTrangThai: filterStockStatus !== 'ALL' ? filterStockStatus : undefined,
        sapHetHang: filterStockStatus === 'SAP_HET' ? true : undefined,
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
  }, [searchTerm, filterCategory, filterStockStatus, currentPage, pageSize]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useRealtimeSync(['products', 'inventory', 'orders', 'categories'], () => {
    fetchProducts({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterCategory('ALL');
    setFilterStockStatus('ALL');
    setCurrentPage(1);
  };

  const [historyProduct, setHistoryProduct] = useState(null);

  const getStockState = (qty) => {
    const n = Number(qty) || 0;
    if (n <= 0) {
      return {
        code: 'HET_HANG',
        label: 'Hết hàng',
        badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
        icon: XCircle
      };
    }
    if (n < 10) {
      return {
        code: 'SAP_HET',
        label: 'Sắp hết',
        badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: AlertTriangle
      };
    }
    return {
      code: 'CON_HANG',
      label: 'Còn hàng',
      badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: CheckCircle2
    };
  };

  const warehouseStats = useMemo(() => {
    let totalUnits = 0;
    let totalInventoryValue = 0;
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const p of products) {
      const qty = Math.max(0, Number(p.soLuongTon) || 0);
      const cost = Math.max(0, Number(p.giaVon) || 0);
      totalUnits += qty;
      totalInventoryValue += qty * cost;

      if (qty === 0) outOfStockCount++;
      else if (qty < 10) lowStockCount++;
      else inStockCount++;
    }

    return {
      totalUnits,
      totalInventoryValue,
      inStockCount,
      lowStockCount,
      outOfStockCount
    };
  }, [products]);

  const productMovements = useMemo(() => {
    if (!historyProduct) return [];
    const movements = [];

    for (const imp of imports) {
      if (imp.trangThai !== 'DA_HOAN_THANH') continue;
      for (const ct of imp.chiTiet || []) {
        if (String(ct.sanPhamId) === String(historyProduct.id)) {
          movements.push({
            id: `IMP-${imp.id}-${ct.id || Math.random()}`,
            type: 'IMPORT',
            date: imp.ngayNhap,
            reference: imp.maPhieu,
            partner: imp.nhaCungCap,
            actor: imp.nguoiNhap,
            qtyChange: +Number(ct.soLuong || 0),
            unitPrice: Number(ct.donGiaNhap ?? ct.donGia ?? 0),
            note: imp.ghiChu || 'Nhập kho'
          });
        }
      }
    }

    for (const ord of orders) {
      for (const ct of ord.chiTietDonHangs || []) {
        if (String(ct.sanPhamId) === String(historyProduct.id)) {
          const isCancelled = ord.trangThai === 'DA_HUY';
          movements.push({
            id: `ORD-${ord.id}-${ct.id || Math.random()}`,
            type: isCancelled ? 'ORDER_CANCELLED' : 'ORDER_SALE',
            date: ord.ngayDat,
            reference: ord.maDonHang,
            partner: ord.khachHang,
            actor: isCancelled ? 'Hoàn kho' : 'Xuất bán',
            qtyChange: isCancelled ? 0 : -Number(ct.soLuong || 0),
            unitPrice: Number(ct.donGia || 0),
            note: isCancelled ? 'Đơn hủy' : 'Đơn hàng'
          });
        }
      }
    }

    return movements.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [historyProduct, imports, orders]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kho Hàng"
        icon={Warehouse}
        actionLabel="Nhập kho"
        onAction={() => navigate('/admin/inventory-imports')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Giá trị tồn kho"
          value={formatCurrency(warehouseStats.totalInventoryValue)}
          subtext={`${warehouseStats.totalUnits} đơn vị tồn`}
          icon={DollarSign}
          color="emerald"
        />
        <StatCard
          title="Còn hàng"
          value={`${warehouseStats.inStockCount} SP`}
          subtext="Tồn kho >= 10"
          icon={CheckCircle2}
          color="blue"
        />
        <StatCard
          title="Sắp hết hàng"
          value={`${warehouseStats.lowStockCount} SP`}
          subtext="Tồn kho 1 - 9"
          icon={AlertTriangle}
          color="amber"
        />
        <StatCard
          title="Hết hàng"
          value={`${warehouseStats.outOfStockCount} SP`}
          subtext="Tồn kho = 0"
          icon={XCircle}
          color="rose"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: 'Tất cả' },
          { id: 'CON_HANG', label: 'Còn hàng' },
          { id: 'SAP_HET', label: 'Sắp hết' },
          { id: 'HET_HANG', label: 'Hết hàng' }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => { setFilterStockStatus(tab.id); setCurrentPage(1); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              filterStockStatus === tab.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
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
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả danh mục</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>{c.tenDanhMuc}</option>
          ))}
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner text="Đang tải dữ liệu kho hàng..." />
      ) : productsList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy sản phẩm"
          description="Không có dữ liệu khớp với bộ lọc hiện tại"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã SP</th>
                  <th className="px-4 py-3.5">Sản phẩm</th>
                  <th className="px-4 py-3.5 text-center">Tồn kho</th>
                  <th className="px-4 py-3.5 text-right">Giá vốn</th>
                  <th className="px-4 py-3.5 text-right">Giá trị tồn</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {productsList.map((p) => {
                  const qty = Math.max(0, Number(p.soLuongTon) || 0);
                  const cost = Math.max(0, Number(p.giaVon) || 0);
                  const stockValue = qty * cost;
                  const st = getStockState(qty);
                  const StateIcon = st.icon;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-700 whitespace-nowrap" title={p.id}>
                        {p.maSanPham || `SP-${String(p.id).substring(0, 6).toUpperCase()}`}
                      </td>
                      <td className="px-4 py-3.5 max-w-[260px]">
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
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="font-extrabold text-sm text-slate-900">{qty}</span>{' '}
                        <span className="text-slate-500">{p.donViTinh}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-700 whitespace-nowrap">
                        {formatCurrency(cost)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 text-sm whitespace-nowrap">
                        {formatCurrency(stockValue)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${st.badgeCls}`}>
                          <StateIcon className="w-3.5 h-3.5" />
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setHistoryProduct(p)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-semibold inline-flex items-center gap-1 transition"
                            title="Lịch sử kho"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>Lịch sử</span>
                          </button>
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

      {historyProduct && (
        <Modal
          isOpen={Boolean(historyProduct)}
          onClose={() => setHistoryProduct(null)}
          title={`Lịch Sử Kho: ${historyProduct.tenSanPham}`}
          size="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-slate-500">
                  Mã SP: <strong>{historyProduct.maSanPham || `SP-${String(historyProduct.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`}</strong>
                </span>
                <h4 className="font-extrabold text-sm text-slate-900 mt-0.5">{historyProduct.tenSanPham}</h4>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block">
                  Tồn kho: <strong className="text-emerald-700 text-sm">{historyProduct.soLuongTon} {historyProduct.donViTinh}</strong>
                </span>
                <span className="text-slate-500">
                  Giá vốn: <strong>{formatCurrency(historyProduct.giaVon)}</strong>
                </span>
              </div>
            </div>

            {productMovements.length === 0 ? (
              <div className="py-10 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Chưa có giao dịch nhập xuất.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 whitespace-nowrap">
                    <tr>
                      <th className="p-2.5">Ngày</th>
                      <th className="p-2.5">Giao dịch</th>
                      <th className="p-2.5">Chứng từ</th>
                      <th className="p-2.5 text-center">SL</th>
                      <th className="p-2.5 text-right">Đơn giá</th>
                      <th className="p-2.5">Đối tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {productMovements.map((m) => (
                      <tr key={m.id}>
                        <td className="p-2.5 text-slate-500 whitespace-nowrap">{m.date}</td>
                        <td className="p-2.5 whitespace-nowrap">
                          {m.type === 'IMPORT' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                              Nhập kho
                            </span>
                          ) : m.type === 'ORDER_SALE' ? (
                            <span className="inline-flex items-center gap-1 text-blue-700 font-bold">
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              Xuất bán
                            </span>
                          ) : (
                            <span className="text-amber-700 font-semibold">Hoàn kho</span>
                          )}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-slate-700 whitespace-nowrap">{m.reference}</td>
                        <td className="p-2.5 text-center font-extrabold whitespace-nowrap">
                          <span className={m.qtyChange > 0 ? 'text-emerald-700' : m.qtyChange < 0 ? 'text-rose-600' : 'text-slate-500'}>
                            {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}
                          </span>
                        </td>
                        <td className="p-2.5 text-right font-semibold whitespace-nowrap">{formatCurrency(m.unitPrice)}</td>
                        <td className="p-2.5 text-slate-600 truncate max-w-[180px]" title={m.note || m.partner}>
                          {m.partner}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHistoryProduct(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
