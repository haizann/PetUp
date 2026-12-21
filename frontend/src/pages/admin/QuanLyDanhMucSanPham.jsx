import React, { useState, useCallback, useEffect } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Layers,
  Edit2,
  Trash2,
  FolderOpen,
  CheckCircle2,
  Ban
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState,
  LoadingSpinner
} from '../../components/admin/shared/AdminShared';

export default function QuanLyDanhMucSanPham() {
  const { addCategory, updateCategory, deleteCategory } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const isManagerOrAdmin = ['ADMIN', 'QUAN_LY'].includes(currentUser?.vaiTro);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Backend Data State
  const [categoriesList, setCategoriesList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    tenDanhMuc: '',
    moTa: '',
    trangThai: true
  });

  const fetchCategories = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      let ttParam = undefined;
      if (filterStatus === 'ACTIVE') ttParam = true;
      else if (filterStatus === 'INACTIVE') ttParam = false;

      const res = await apiClient.getFilterCategories({
        keyword: searchTerm.trim() || undefined,
        trangThai: ttParam,
        page: currentPage - 1,
        size: pageSize
      });

      if (res.success && res.data) {
        setCategoriesList(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setCategoriesList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch {
      if (!silent) {
        setCategoriesList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterStatus, currentPage, pageSize]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useRealtimeSync(['categories', 'products'], () => {
    fetchCategories({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
    setCurrentPage(1);
  };

  const handleOpenAdd = () => {
    setFormMode('add');
    setSelectedCategory(null);
    setFormData({ tenDanhMuc: '', moTa: '', trangThai: true });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setFormMode('edit');
    setSelectedCategory(cat);
    setFormData({
      tenDanhMuc: cat.tenDanhMuc || '',
      moTa: cat.moTa || '',
      trangThai: cat.trangThai !== false
    });
    setIsFormModalOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.tenDanhMuc.trim()) {
      showToast('Vui lòng nhập tên danh mục!', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = formMode === 'add'
        ? await addCategory(formData)
        : await updateCategory(selectedCategory.id, formData);

      if (res?.success !== false) {
        setIsFormModalOpen(false);
        showToast(
          formMode === 'add' ? 'Thêm danh mục thành công!' : 'Cập nhật danh mục thành công!',
          'success'
        );
        fetchCategories();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu danh mục'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    try {
      const res = await updateCategory(cat.id, {
        tenDanhMuc: cat.tenDanhMuc,
        moTa: cat.moTa,
        trangThai: !cat.trangThai
      });
      if (res?.success !== false) {
        showToast(
          !cat.trangThai ? 'Đã kích hoạt danh mục!' : 'Đã ngừng hoạt động danh mục!',
          'success'
        );
        fetchCategories();
      } else {
        showToast(res?.message || 'Không thể đổi trạng thái danh mục', 'error');
      }
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };

  const handleRequestDelete = (cat) => {
    if (cat.productCount > 0 || cat.soLuongSanPham > 0) {
      showToast(
        `Không thể xóa danh mục "${cat.tenDanhMuc}" vì đang có ${cat.productCount || cat.soLuongSanPham} sản phẩm.`,
        'warning'
      );
      return;
    }
    setSelectedCategory(cat);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedCategory) return;
    setSubmitting(true);
    try {
      const res = await deleteCategory(selectedCategory.id);
      if (res?.success !== false) {
        setIsDeleteModalOpen(false);
        setSelectedCategory(null);
        showToast('Đã xóa danh mục!', 'success');
        fetchCategories();
      } else {
        setIsDeleteModalOpen(false);
        showToast('Lỗi: ' + (res?.message || 'Không thể xóa danh mục'), 'error');
      }
    } catch (err) {
      setIsDeleteModalOpen(false);
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Danh Mục Sản Phẩm"
        icon={Layers}
        actionLabel="Thêm danh mục"
        onAction={handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo mã hoặc tên danh mục..."
        onReset={handleResetFilter}
      >
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Hoạt động</option>
          <option value="INACTIVE">Ngừng hoạt động</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner text="Đang tải danh mục..." />
      ) : categoriesList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy danh mục"
          description="Chưa có danh mục phù hợp với bộ lọc"
          actionLabel="Tạo danh mục"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã DM</th>
                  <th className="px-4 py-3.5">Tên danh mục</th>
                  <th className="px-4 py-3.5">Mô tả</th>
                  <th className="px-4 py-3.5 text-center">Số SP</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {categoriesList.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-700 whitespace-nowrap" title={c.id}>
                      {c.maDanhMuc || `DM-${String(c.id).substring(0, 6).toUpperCase()}`}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5 max-w-[240px]">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <FolderOpen className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-slate-800 text-sm truncate" title={c.tenDanhMuc}>
                          {c.tenDanhMuc}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 max-w-xs">
                      <div className="truncate" title={c.moTa || ''}>
                        {c.moTa || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold">
                        {c.soLuongSanPham ?? c.productCount ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {c.trangThai !== false ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          Hoạt động
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-semibold">
                          Ngừng hoạt động
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                          title="Sửa"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                          title={c.trangThai !== false ? 'Ngừng hoạt động' : 'Kích hoạt'}
                        >
                          {c.trangThai !== false ? (
                            <Ban className="w-4 h-4" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          )}
                        </button>
                        {isManagerOrAdmin && (
                          <button
                            type="button"
                            onClick={() => handleRequestDelete(c)}
                            className={`p-1.5 rounded-lg transition ${
                              (c.soLuongSanPham || c.productCount) > 0
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                            }`}
                            title={
                              (c.soLuongSanPham || c.productCount) > 0
                                ? `Đang có ${c.soLuongSanPham || c.productCount} sản phẩm`
                                : 'Xóa'
                            }
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={formMode === 'add' ? 'Thêm Danh Mục' : 'Sửa Danh Mục'}
        size="md"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tên danh mục *</label>
              <input
                type="text"
                required
                value={formData.tenDanhMuc}
                onChange={(e) => setFormData({ ...formData, tenDanhMuc: e.target.value })}
                placeholder="Nhập tên danh mục"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trạng thái</label>
              <select
                value={formData.trangThai ? 'true' : 'false'}
                onChange={(e) => setFormData({ ...formData, trangThai: e.target.value === 'true' })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="true">Hoạt động</option>
                <option value="false">Ngừng hoạt động</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mô tả</label>
            <textarea
              rows="3"
              value={formData.moTa}
              onChange={(e) => setFormData({ ...formData, moTa: e.target.value })}
              placeholder="Mô tả ngắn gọn..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium text-xs"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg text-xs shadow-xs transition"
            >
              {submitting ? 'Đang lưu...' : formMode === 'add' ? 'Tạo danh mục' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xóa danh mục"
        message={`Bạn có chắc muốn xóa danh mục "${selectedCategory?.tenDanhMuc}"?`}
        confirmText="Xóa"
        isDanger={true}
      />
    </div>
  );
}
