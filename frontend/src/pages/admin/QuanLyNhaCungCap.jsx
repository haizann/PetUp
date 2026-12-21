import React, { useState } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useToast } from '../../contexts/ThongBaoContext';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';
import {
  Truck,
  Trash2,
  Edit2,
  Phone,
  Mail,
  MapPin,
  Building,
  FileText,
  Power
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState
} from '../../components/admin/shared/AdminShared';

const INITIAL_FORM = {
  tenNhaCungCap: '',
  nguoiDaiDien: '',
  soDienThoai: '',
  email: '',
  diaChi: '',
  ghiChu: '',
  trangThai: true
};

const shortSupplierCode = (id) => {
  if (!id) return 'NCC---';
  return `NCC-${String(id).replace(/-/g, '').substring(0, 6).toUpperCase()}`;
};

export default function QuanLyNhaCungCap() {
  const { suppliers, addSupplier, updateSupplier, toggleSupplierStatus, deleteSupplier } = useAdminData();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState(INITIAL_FORM);

  const filteredSuppliers = suppliers.filter((s) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      shortSupplierCode(s.id).toLowerCase().includes(q) ||
      s.tenNhaCungCap?.toLowerCase().includes(q) ||
      s.nguoiDaiDien?.toLowerCase().includes(q) ||
      s.soDienThoai?.includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.diaChi?.toLowerCase().includes(q);
    const isActive = s.trangThai !== false;
    const matchesStatus =
      filterStatus === 'ALL' ||
      (filterStatus === 'ACTIVE' && isActive) ||
      (filterStatus === 'INACTIVE' && !isActive);
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredSuppliers.length / pageSize) || 1;
  const paginatedSuppliers = filteredSuppliers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData(INITIAL_FORM);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (s) => {
    setEditingSupplier(s);
    setFormData({
      tenNhaCungCap: s.tenNhaCungCap || '',
      nguoiDaiDien: s.nguoiDaiDien || '',
      soDienThoai: s.soDienThoai || '',
      email: s.email || '',
      diaChi: s.diaChi || '',
      ghiChu: s.ghiChu || '',
      trangThai: s.trangThai !== false
    });
    setIsFormModalOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.tenNhaCungCap.trim()) {
      showToast('Vui lòng nhập tên nhà cung cấp!', 'error');
      return;
    }
    const phoneErr = validatePhone(formData.soDienThoai, { required: false });
    if (phoneErr) {
      showToast(phoneErr, 'error');
      return;
    }
    const emailErr = validateEmail(formData.email, { required: false });
    if (emailErr) {
      showToast(emailErr, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        tenNhaCungCap: formData.tenNhaCungCap.trim(),
        nguoiDaiDien: formData.nguoiDaiDien.trim() || null,
        soDienThoai: formData.soDienThoai.trim() || null,
        email: formData.email.trim() || null,
        diaChi: formData.diaChi.trim() || null,
        ghiChu: formData.ghiChu.trim() || null,
        trangThai: Boolean(formData.trangThai)
      };

      const res = editingSupplier
        ? await updateSupplier(editingSupplier.id, payload)
        : await addSupplier(payload);

      if (res?.success) {
        showToast(
          editingSupplier ? 'Đã cập nhật thông tin nhà cung cấp!' : 'Đã thêm nhà cung cấp mới!',
          'success'
        );
        setIsFormModalOpen(false);
        setEditingSupplier(null);
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu nhà cung cấp'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (s) => {
    const nextStatus = !(s.trangThai !== false);
    setSubmitting(true);
    try {
      const res = await toggleSupplierStatus(s.id, nextStatus);
      if (res?.success) {
        showToast(
          nextStatus ? 'Đã kích hoạt lại nhà cung cấp!' : 'Đã chuyển nhà cung cấp sang ngừng hoạt động!',
          'success'
        );
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật trạng thái'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedSupplier) return;
    setSubmitting(true);
    try {
      const res = await deleteSupplier(selectedSupplier.id);
      if (res?.success) {
        showToast('Đã xóa nhà cung cấp!', 'success');
        setIsDeleteModalOpen(false);
        setSelectedSupplier(null);
      } else {
        showToast(res?.message || 'Không thể xóa nhà cung cấp này', 'error');
        setIsDeleteModalOpen(false);
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nhà Cung Cấp"
        icon={Truck}
        actionLabel="Thêm nhà cung cấp"
        onAction={handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Tìm theo tên đối tác, người đại diện, SĐT hoặc email..."
        onReset={() => {
          setSearchTerm('');
          setFilterStatus('ALL');
          setCurrentPage(1);
        }}
      >
        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value);
            setCurrentPage(1);
          }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="INACTIVE">Ngừng hoạt động</option>
        </select>
      </SearchFilterBar>

      {paginatedSuppliers.length === 0 ? (
        <EmptyState
          title="Không tìm thấy nhà cung cấp"
          description="Chưa có nhà cung cấp phù hợp với bộ lọc hiện tại"
          actionLabel="Thêm nhà cung cấp"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedSuppliers.map((s) => {
            const isActive = s.trangThai !== false;
            return (
              <div
                key={s.id}
                className={`bg-white rounded-2xl border p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between ${
                  isActive ? 'border-slate-200/80' : 'border-slate-200/60 opacity-75'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold flex-shrink-0">
                      <Building className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 whitespace-nowrap">
                        {s.soPhieuNhap || 0} phiếu nhập
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-base text-slate-800 truncate" title={s.tenNhaCungCap}>
                      {s.tenNhaCungCap}
                    </h3>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Đại diện:</span>
                      <strong className="text-slate-700 truncate" title={s.nguoiDaiDien}>
                        {s.nguoiDaiDien || '—'}
                      </strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="whitespace-nowrap">{s.soDienThoai || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate" title={s.email}>{s.email || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate" title={s.diaChi}>{s.diaChi || '—'}</span>
                    </div>
                    {s.ghiChu && (
                      <div className="flex items-start gap-2 pt-1 text-slate-500">
                        <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2" title={s.ghiChu}>{s.ghiChu}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
                  <span className="text-slate-400 font-mono text-[11px]" title={s.id}>
                    {shortSupplierCode(s.id)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleToggleStatus(s)}
                      className={`p-1.5 rounded-lg transition disabled:opacity-50 ${
                        isActive
                          ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                          : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                      }`}
                      title={isActive ? 'Chuyển sang ngừng hoạt động' : 'Kích hoạt hoạt động'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(s)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Chỉnh sửa"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSupplier(s);
                        setIsDeleteModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={filteredSuppliers.length}
        pageSize={pageSize}
      />

      <Modal
        isOpen={isFormModalOpen}
        onClose={() => !submitting && setIsFormModalOpen(false)}
        title={editingSupplier ? 'Chỉnh Sửa Nhà Cung Cấp' : 'Thêm Nhà Cung Cấp'}
        size="md"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-sm">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tên nhà cung cấp *</label>
            <input
              type="text"
              required
              value={formData.tenNhaCungCap}
              onChange={(e) => setFormData({ ...formData, tenNhaCungCap: e.target.value })}
              placeholder="Nhập tên nhà cung cấp"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Người đại diện</label>
              <input
                type="text"
                value={formData.nguoiDaiDien}
                onChange={(e) => setFormData({ ...formData, nguoiDaiDien: e.target.value })}
                placeholder="Nhập tên người đại diện"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Số điện thoại</label>
              <input
                type="tel"
                value={formData.soDienThoai}
                onChange={(e) => setFormData({ ...formData, soDienThoai: e.target.value })}
                placeholder="Nhập số điện thoại"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Nhập địa chỉ email"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trạng thái</label>
              <select
                value={formData.trangThai ? 'true' : 'false'}
                onChange={(e) => setFormData({ ...formData, trangThai: e.target.value === 'true' })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="true">Đang hoạt động</option>
                <option value="false">Ngừng hoạt động</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Địa chỉ</label>
            <input
              type="text"
              value={formData.diaChi}
              onChange={(e) => setFormData({ ...formData, diaChi: e.target.value })}
              placeholder="Nhập địa chỉ"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea
              rows={3}
              value={formData.ghiChu}
              onChange={(e) => setFormData({ ...formData, ghiChu: e.target.value })}
              placeholder="Nhập ghi chú về nhà cung cấp"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsFormModalOpen(false)}
              className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium text-xs disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => !submitting && setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xóa nhà cung cấp"
        message={`Bạn có chắc muốn xóa nhà cung cấp "${selectedSupplier?.tenNhaCungCap}"?`}
        confirmText="Xóa"
      />
    </div>
  );
}
