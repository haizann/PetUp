import React, { useState, useCallback, useEffect } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useToast } from '../../contexts/ThongBaoContext';
import { useAuth } from '../../contexts/XacThucContext';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Boxes,
  Plus,
  Eye,
  Pencil,
  Trash2,
  PackagePlus,
  CheckCircle2,
  FileEdit
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  Pagination,
  EmptyState,
  LoadingSpinner,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

export default function QuanLyPhieuNhapKho() {
  const {
    suppliers,
    products,
    categories,
    addImport,
    updateImport,
    completeImport,
    deleteImport
  } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Backend Data & Options
  const [importsList, setImportsList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);

  // Load dynamic options
  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiClient.getTuyChon('trang-thai-phieu-nhap'),
      apiClient.getCategories()
    ]).then(([statusRes, catRes]) => {
      if (mounted) {
        if (statusRes.success) setStatusOptions(statusRes.data || []);
        if (catRes.success) setCategoryOptions(catRes.data || []);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Fetch imports from backend API
  const fetchImports = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterImports({
        keyword: searchTerm.trim() || undefined,
        trangThai: filterStatus !== 'ALL' ? filterStatus : undefined,
        tuNgay: filterDateFrom || undefined,
        denNgay: filterDateTo || undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        const normalized = (res.data.content || []).map((i) => ({
          ...i,
          maPhieu: i.maPhieu || `PN-${String(i.id || '').replace(/-/g, '').substring(0, 6).toUpperCase()}`,
          nhaCungCap: i.tenNhaCungCap || i.nhaCungCap || '—',
          nguoiNhap: i.tenNhanVien || i.nguoiNhap || 'Nhân viên kho',
          ngayNhap: i.ngayNhap ? String(i.ngayNhap).replace('T', ' ').substring(0, 16) : '—',
          chiTiet: i.chiTiet || i.chiTietPhieuNhaps || []
        }));
        setImportsList(normalized);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setImportsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch {
      if (!silent) {
        setImportsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterStatus, filterDateFrom, filterDateTo, currentPage, pageSize]);

  useEffect(() => {
    fetchImports();
  }, [fetchImports]);

  useRealtimeSync(['inventory', 'suppliers', 'products'], () => {
    fetchImports({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
    setFilterDateFrom('');
    setFilterDateTo('');
    setCurrentPage(1);
  };

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedImport, setSelectedImport] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'complete' | 'delete', imp }
  const [submitting, setSubmitting] = useState(false);
  const [processingAction, setProcessingAction] = useState(false);

  const activeSuppliers = suppliers.filter((s) => s.trangThai !== false);
  const [supplierId, setSupplierId] = useState('');
  const [importNote, setImportNote] = useState('');
  const [importItems, setImportItems] = useState([]);

  const createEmptyRow = (isNewProduct = false) => ({
    isNewProduct,
    sanPhamId: '',
    tenSanPham: '',
    danhMucId: categoryOptions[0]?.id || categories[0]?.id || '',
    giaBan: '',
    donViTinh: 'Gói',
    soLuong: 10,
    donGiaNhap: '',
    thanhTien: 0
  });

  const handleOpenAdd = () => {
    setEditingDraft(null);
    setSupplierId(activeSuppliers[0]?.id || '');
    setImportNote('');
    setImportItems([createEmptyRow(false)]);
    setIsAddModalOpen(true);
  };

  const handleOpenEditDraft = (imp) => {
    setIsDetailModalOpen(false);
    setEditingDraft(imp);
    setSupplierId(imp.nhaCungCapId || activeSuppliers[0]?.id || '');
    setImportNote(imp.ghiChu || '');
    const mappedItems = (imp.chiTiet || []).map((item) => {
      const qty = Number(item.soLuong) || 1;
      const price = item.donGiaNhap ?? item.donGia ?? 0;
      return {
        isNewProduct: false,
        sanPhamId: item.sanPhamId || '',
        tenSanPham: item.tenSanPham || '',
        danhMucId: categoryOptions[0]?.id || categories[0]?.id || '',
        giaBan: '',
        donViTinh: 'Gói',
        soLuong: qty,
        donGiaNhap: price,
        thanhTien: qty * Number(price || 0)
      };
    });
    setImportItems(mappedItems.length > 0 ? mappedItems : [createEmptyRow(false)]);
    setIsAddModalOpen(true);
  };

  const handleAddItemRow = (isNewProduct = false) => {
    if (!isNewProduct) {
      const existingProductRowsCount = importItems.filter(r => !r.isNewProduct).length;
      if (products.length === 0) {
        showToast('Hiện chưa có sản phẩm nào trong cửa hàng!', 'warning');
        return;
      }
      if (existingProductRowsCount >= products.length) {
        showToast('Đã đạt số lượng sản phẩm có sẵn tối đa trong phiếu nhập!', 'warning');
        return;
      }
    }
    setImportItems(prev => [...prev, createEmptyRow(isNewProduct)]);
  };

  const handleRemoveItemRow = (idx) => {
    if (importItems.length > 1) {
      setImportItems(prev => prev.filter((_, i) => i !== idx));
    }
  };

  const handleItemChange = (idx, field, value) => {
    setImportItems(prev => {
      const updated = [...prev];
      const current = { ...updated[idx] };

      if (field === 'isNewProduct') {
        const isNew = Boolean(value);
        current.isNewProduct = isNew;
        current.sanPhamId = '';
        current.tenSanPham = '';
      } else if (field === 'sanPhamId') {
        if (value) {
          const isDuplicate = prev.some(
            (r, rIdx) => rIdx !== idx && !r.isNewProduct && String(r.sanPhamId) === String(value)
          );
          if (isDuplicate) {
            showToast('Sản phẩm này đã được chọn ở dòng khác trong phiếu nhập!', 'warning');
            return prev;
          }
        }
        const prod = products.find(p => String(p.id) === String(value));
        current.sanPhamId = value;
        current.tenSanPham = prod ? prod.tenSanPham : '';
      } else if (field === 'soLuong') {
        const qty = value === '' ? '' : Math.max(1, Number(value) || 1);
        current.soLuong = qty;
        const numQty = Number(qty) || 0;
        const numPrice = current.donGiaNhap === '' ? 0 : Number(current.donGiaNhap) || 0;
        current.thanhTien = numQty * numPrice;
      } else if (field === 'donGiaNhap') {
        current.donGiaNhap = value;
        const numQty = Number(current.soLuong) || 0;
        const numPrice = value === '' ? 0 : Math.max(0, Number(value) || 0);
        current.thanhTien = numQty * numPrice;
      } else {
        current[field] = value;
      }

      updated[idx] = current;
      return updated;
    });
  };

  const totalCalculatedAmount = importItems.reduce((s, item) => s + (Number(item.thanhTien) || 0), 0);

  const submitImportWithStatus = async (targetStatus) => {
    if (!supplierId) {
      showToast('Vui lòng chọn nhà cung cấp đang hoạt động!', 'warning');
      return;
    }

    const isDraft = targetStatus === 'BAN_NHAP';
    const seenExistingIds = new Set();
    const seenNewNames = new Set();

    for (let i = 0; i < importItems.length; i++) {
      const row = importItems[i];
      if (!row.isNewProduct) {
        if (!row.sanPhamId) {
          showToast(`Dòng ${i + 1}: Vui lòng chọn sản phẩm!`, 'warning');
          return;
        }
        const key = String(row.sanPhamId);
        if (seenExistingIds.has(key)) {
          showToast(`Dòng ${i + 1}: Sản phẩm "${row.tenSanPham || ''}" bị trùng lặp trong phiếu nhập!`, 'warning');
          return;
        }
        seenExistingIds.add(key);
      }
      if (row.isNewProduct) {
        if (isDraft) {
          showToast(
            `Dòng ${i + 1}: Bản nháp chỉ áp dụng cho sản phẩm có sẵn để không tạo dữ liệu bên sản phẩm. Hãy chọn "Lưu & Hoàn thành" khi nhập sản phẩm mới.`,
            'warning'
          );
          return;
        }
        if (!row.tenSanPham?.trim()) {
          showToast(`Dòng ${i + 1}: Vui lòng nhập tên sản phẩm mới!`, 'warning');
          return;
        }
        const normalizedNewName = row.tenSanPham.trim().toLowerCase();
        if (seenNewNames.has(normalizedNewName)) {
          showToast(`Dòng ${i + 1}: Tên sản phẩm mới "${row.tenSanPham.trim()}" bị trùng lặp!`, 'warning');
          return;
        }
        seenNewNames.add(normalizedNewName);
        if (!row.danhMucId) {
          showToast(`Dòng ${i + 1}: Vui lòng chọn danh mục!`, 'warning');
          return;
        }
        if (row.giaBan === '' || Number(row.giaBan) <= 0) {
          showToast(`Dòng ${i + 1}: Vui lòng nhập giá bán hợp lệ!`, 'warning');
          return;
        }
      }
      if (!row.soLuong || Number(row.soLuong) <= 0) {
        showToast(`Dòng ${i + 1}: Số lượng phải lớn hơn 0!`, 'warning');
        return;
      }
      if (row.donGiaNhap === '' || row.donGiaNhap === null || Number(row.donGiaNhap) < 0) {
        showToast(`Dòng ${i + 1}: Vui lòng nhập đơn giá nhập hợp lệ!`, 'warning');
        return;
      }
    }

    setSubmitting(true);
    try {
      const selectedSup = activeSuppliers.find((s) => String(s.id) === String(supplierId));
      const payload = {
        nhaCungCapId: supplierId,
        nhaCungCap: selectedSup?.tenNhaCungCap || '',
        nguoiNhap: currentUser?.hoTen || 'Nhân viên kho',
        ngayNhap: new Date().toISOString().split('T')[0],
        tongTien: totalCalculatedAmount,
        ghiChu: importNote.trim(),
        trangThai: targetStatus,
        chiTiet: importItems
      };

      const res = editingDraft
        ? await updateImport(editingDraft.id, payload)
        : await addImport(payload);

      if (res?.success !== false) {
        setIsAddModalOpen(false);
        setEditingDraft(null);
        if (isDraft) {
          showToast(
            editingDraft ? 'Đã cập nhật bản nháp phiếu nhập!' : 'Đã lưu bản nháp phiếu nhập (chưa thay đổi tồn kho/giá nhập sản phẩm)!',
            'success'
          );
        } else {
          showToast('Đã hoàn thành phiếu nhập kho và cập nhật tồn kho sản phẩm!', 'success');
        }
        fetchImports();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu phiếu nhập'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    await submitImportWithStatus('DA_HOAN_THANH');
  };

  const handleConfirmAction = async () => {
    if (!confirmAction?.imp) return;
    setProcessingAction(true);
    try {
      if (confirmAction.type === 'complete') {
        const res = await completeImport(confirmAction.imp.id);
        if (res?.success !== false) {
          showToast('Đã xác nhận hoàn thành phiếu nhập và cập nhật tồn kho, giá vốn sản phẩm!', 'success');
          setConfirmAction(null);
          setIsDetailModalOpen(false);
          setSelectedImport(null);
          fetchImports();
        } else {
          showToast('Lỗi: ' + (res?.message || 'Không thể hoàn thành phiếu nhập'), 'error');
        }
      } else if (confirmAction.type === 'delete') {
        const res = await deleteImport(confirmAction.imp.id);
        if (res?.success !== false) {
          showToast('Đã xóa bản nháp phiếu nhập!', 'success');
          setConfirmAction(null);
          setIsDetailModalOpen(false);
          setSelectedImport(null);
          fetchImports();
        } else {
          showToast('Lỗi: ' + (res?.message || 'Không thể xóa bản nháp'), 'error');
        }
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Phiếu Nhập Kho"
        icon={Boxes}
        actionLabel="Lập phiếu nhập"
        onAction={handleOpenAdd}
      />

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-slate-600">
          Tổng số phiếu nhập: <strong className="text-slate-900 text-sm font-bold">{totalElements}</strong>
        </div>
      </div>

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo mã phiếu, nhà cung cấp hoặc người nhập..."
        onReset={handleResetFilter}
      >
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

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400">Từ:</span>
          <input
            type="date"
            value={filterDateFrom}
            onChange={(e) => { setFilterDateFrom(e.target.value); setCurrentPage(1); }}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
          />
          <span className="text-slate-400">Đến:</span>
          <input
            type="date"
            value={filterDateTo}
            onChange={(e) => { setFilterDateTo(e.target.value); setCurrentPage(1); }}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
          />
        </div>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner text="Đang tải danh sách phiếu nhập..." />
      ) : importsList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy phiếu nhập"
          description="Chưa có phiếu nhập kho phù hợp với bộ lọc"
          actionLabel="Tạo phiếu nhập"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã phiếu</th>
                  <th className="px-4 py-3.5">Nhà cung cấp</th>
                  <th className="px-4 py-3.5">Ngày nhập</th>
                  <th className="px-4 py-3.5">Người lập</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-center">Mặt hàng</th>
                  <th className="px-4 py-3.5 text-right">Tổng tiền</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {importsList.map((imp) => {
                  const statusOpt = statusOptions.find(o => o.code === imp.trangThai);
                  const statusLabel = statusOpt?.label || imp.trangThai;
                  const isDraft = imp.trangThai === 'BAN_NHAP';

                  return (
                    <tr key={imp.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">{imp.maPhieu}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800 max-w-[220px]">
                        <div className="truncate" title={imp.nhaCungCap}>
                          {imp.nhaCungCap}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">{imp.ngayNhap}</td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{imp.nguoiNhap}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={imp.trangThai} label={statusLabel} />
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          {imp.chiTiet?.length || 0} SP
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 text-sm whitespace-nowrap">
                        {formatCurrency(imp.tongTien)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {isDraft && (
                            <>
                              <button
                                onClick={() => handleOpenEditDraft(imp)}
                                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                                title="Chỉnh sửa bản nháp"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Sửa</span>
                              </button>
                              <button
                                onClick={() => setConfirmAction({ type: 'complete', imp })}
                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                                title="Xác nhận hoàn thành phiếu nhập"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Hoàn thành</span>
                              </button>
                              <button
                                onClick={() => setConfirmAction({ type: 'delete', imp })}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg transition"
                                title="Xóa bản nháp"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => { setSelectedImport(imp); setIsDetailModalOpen(true); }}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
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

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); setEditingDraft(null); }}
        title={editingDraft ? `Chỉnh Sửa Bản Nháp: ${editingDraft.maPhieu}` : 'Lập Phiếu Nhập Kho'}
        size="xl"
      >
        <form onSubmit={handleSubmitAdd} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nhà cung cấp *</label>
              <select
                required
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">Chọn nhà cung cấp</option>
                {activeSuppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tenNhaCungCap}{s.soDienThoai ? ` (${s.soDienThoai})` : ''}
                  </option>
                ))}
              </select>
              {activeSuppliers.length === 0 && (
                <p className="text-[11px] text-amber-700 mt-1">
                  Chưa có nhà cung cấp nào đang hoạt động. Vui lòng thêm tại mục Nhà Cung Cấp trước.
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ghi chú</label>
              <input
                type="text"
                value={importNote}
                onChange={(e) => setImportNote(e.target.value)}
                placeholder="Nhập ghi chú phiếu nhập"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                Danh sách sản phẩm nhập
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddItemRow(false)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm SP có sẵn</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddItemRow(true)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 transition"
                >
                  <PackagePlus className="w-3.5 h-3.5" />
                  <span>Nhập SP mới</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 border border-slate-200 p-3.5 rounded-xl bg-slate-50 max-h-[50vh] overflow-y-auto">
              {importItems.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-700">Dòng #{idx + 1}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.isNewProduct
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {item.isNewProduct ? 'SP mới' : 'SP có sẵn'}
                      </span>
                    </div>
                    {importItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(idx)}
                        className="text-rose-500 hover:text-rose-700 font-semibold flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>

                  {!item.isNewProduct ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-5">
                        <label className="block font-semibold text-slate-600 mb-1">Sản phẩm *</label>
                        <select
                          required
                          value={item.sanPhamId}
                          onChange={(e) => handleItemChange(idx, 'sanPhamId', e.target.value)}
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          <option value="">Chọn sản phẩm</option>
                          {products.map((p) => {
                            const selectedInOtherRow = importItems.some(
                              (other, otherIdx) =>
                                otherIdx !== idx && !other.isNewProduct && String(other.sanPhamId) === String(p.id)
                            );
                            return (
                              <option key={p.id} value={p.id} disabled={selectedInOtherRow}>
                                {p.tenSanPham} (Tồn: {p.soLuongTon}){selectedInOtherRow ? ' — Đã chọn' : ''}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block font-semibold text-slate-600 mb-1">Số lượng *</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.soLuong}
                          onChange={(e) => handleItemChange(idx, 'soLuong', e.target.value)}
                          className="w-full p-2 border border-slate-200 rounded-lg text-center focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block font-semibold text-slate-600 mb-1">Đơn giá nhập (VNĐ) *</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          required
                          value={item.donGiaNhap}
                          onChange={(e) => handleItemChange(idx, 'donGiaNhap', e.target.value)}
                          placeholder="0"
                          className="w-full p-2 border border-slate-200 rounded-lg text-right focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="md:col-span-2 text-right">
                        <span className="block text-[11px] text-slate-400">Thành tiền</span>
                        <span className="font-extrabold text-sm text-emerald-700">
                          {formatCurrency(item.thanhTien)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Tên sản phẩm *</label>
                          <input
                            type="text"
                            required
                            value={item.tenSanPham}
                            onChange={(e) => handleItemChange(idx, 'tenSanPham', e.target.value)}
                            placeholder="Tên sản phẩm..."
                            className="w-full p-2 border border-slate-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Danh mục *</label>
                          <select
                            value={item.danhMucId}
                            onChange={(e) => handleItemChange(idx, 'danhMucId', e.target.value)}
                            className="w-full p-2 border border-slate-200 rounded-lg"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>{c.tenDanhMuc}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Đơn vị tính</label>
                          <input
                            type="text"
                            value={item.donViTinh}
                            onChange={(e) => handleItemChange(idx, 'donViTinh', e.target.value)}
                            placeholder="Gói, Hộp..."
                            className="w-full p-2 border border-slate-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Số lượng *</label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={item.soLuong}
                            onChange={(e) => handleItemChange(idx, 'soLuong', e.target.value)}
                            className="w-full p-2 border border-slate-200 rounded-lg text-center"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Đơn giá nhập (VNĐ) *</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            required
                            value={item.donGiaNhap}
                            onChange={(e) => handleItemChange(idx, 'donGiaNhap', e.target.value)}
                            placeholder="0"
                            className="w-full p-2 border border-slate-200 rounded-lg text-right"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Giá bán lẻ (VNĐ) *</label>
                          <input
                            type="number"
                            min="1"
                            step="any"
                            required
                            value={item.giaBan}
                            onChange={(e) => handleItemChange(idx, 'giaBan', e.target.value)}
                            placeholder="0"
                            className="w-full p-2 border border-slate-200 rounded-lg text-right"
                          />
                        </div>
                        <div className="text-right">
                          <span className="block text-[11px] text-slate-400">Thành tiền</span>
                          <span className="font-extrabold text-sm text-emerald-700">
                            {formatCurrency(item.thanhTien)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 font-bold text-emerald-900 text-sm">
              <span>Tổng cộng:</span>
              <span className="text-base text-emerald-800">{formatCurrency(totalCalculatedAmount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => { setIsAddModalOpen(false); setEditingDraft(null); }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitImportWithStatus('BAN_NHAP')}
              className="px-4 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 disabled:opacity-60 text-amber-800 font-semibold rounded-lg text-xs inline-flex items-center gap-1.5 transition"
            >
              <FileEdit className="w-3.5 h-3.5" />
              <span>{submitting ? 'Đang lưu...' : 'Lưu bản nháp'}</span>
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg text-xs shadow-xs inline-flex items-center gap-1.5 transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{submitting ? 'Đang xử lý...' : 'Lưu & Hoàn thành'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {selectedImport && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Phiếu Nhập: ${selectedImport.maPhieu}`}
          size="lg"
        >
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-800">
                <span>Nhà cung cấp: {selectedImport.nhaCungCap}</span>
                <StatusBadge
                  status={selectedImport.trangThai}
                  label={statusOptions.find((o) => o.code === selectedImport.trangThai)?.label || selectedImport.trangThai}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-slate-600">
                <span>Người lập: <strong>{selectedImport.nguoiNhap}</strong></span>
                <span>Ngày nhập: <strong>{selectedImport.ngayNhap}</strong></span>
              </div>
              {selectedImport.ghiChu && (
                <div className="text-slate-500">Ghi chú: {selectedImport.ghiChu}</div>
              )}
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 whitespace-nowrap">
                  <tr>
                    <th className="p-2.5">Sản phẩm</th>
                    <th className="p-2.5 text-center">Số lượng</th>
                    <th className="p-2.5 text-right">Đơn giá nhập</th>
                    <th className="p-2.5 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedImport.chiTiet?.map((item, i) => {
                    const historicalUnitPrice = item.donGiaNhap ?? item.donGia ?? 0;
                    const lineTotal = item.thanhTien ?? (Number(item.soLuong || 0) * Number(historicalUnitPrice));
                    return (
                      <tr key={item.id || i}>
                        <td className="p-2.5 font-semibold text-slate-800 max-w-[240px]">
                          <div className="truncate" title={item.tenSanPham}>{item.tenSanPham}</div>
                        </td>
                        <td className="p-2.5 text-center font-bold whitespace-nowrap">{item.soLuong}</td>
                        <td className="p-2.5 text-right text-slate-700 font-medium whitespace-nowrap">
                          {formatCurrency(historicalUnitPrice)}
                        </td>
                        <td className="p-2.5 text-right font-bold text-emerald-700 whitespace-nowrap">
                          {formatCurrency(lineTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 font-bold text-emerald-900 text-sm">
              <span>Tổng cộng:</span>
              <span className="text-base">{formatCurrency(selectedImport.tongTien)}</span>
            </div>

            {selectedImport.trangThai === 'BAN_NHAP' && (
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'delete', imp: selectedImport })}
                  className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa bản nháp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditDraft(selectedImport)}
                  className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'complete', imp: selectedImport })}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-xs transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Xác nhận hoàn thành</span>
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}

      {confirmAction && (
        <Modal
          isOpen={Boolean(confirmAction)}
          onClose={() => !processingAction && setConfirmAction(null)}
          title={confirmAction.type === 'complete' ? 'Xác Nhận Hoàn Thành Phiếu Nhập' : 'Xác Nhận Xóa Bản Nháp'}
          size="sm"
        >
          <div className="space-y-4 text-xs text-slate-600">
            <p className="leading-relaxed">
              {confirmAction.type === 'complete'
                ? `Xác nhận hoàn thành phiếu nhập ${confirmAction.imp.maPhieu}? Hệ thống sẽ cộng tồn kho và cập nhật giá vốn bình quân cho các sản phẩm trong phiếu.`
                : `Bạn có chắc muốn xóa bản nháp ${confirmAction.imp.maPhieu}?`}
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={processingAction}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={processingAction}
                onClick={handleConfirmAction}
                className={`px-4 py-2 text-white font-semibold rounded-lg transition disabled:opacity-60 ${
                  confirmAction.type === 'complete'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {processingAction
                  ? 'Đang xử lý...'
                  : confirmAction.type === 'complete'
                    ? 'Xác nhận hoàn thành'
                    : 'Xóa bản nháp'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
