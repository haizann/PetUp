import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Syringe,
  Eye,
  Edit2,
  Trash2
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

const DOI_TUONG_OPTIONS = [
  { code: 'CHO', label: 'Chó', badge: 'bg-amber-50/80 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
  { code: 'MEO', label: 'Mèo', badge: 'bg-sky-50/80 text-sky-800 border-sky-200/80', dot: 'bg-sky-500' },
  { code: 'CA_HAI', label: 'Chó & Mèo', badge: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80', dot: 'bg-emerald-500' }
];

const getDoiTuongMeta = (code) => {
  const found = DOI_TUONG_OPTIONS.find((item) => item.code === code);
  return found || DOI_TUONG_OPTIONS[2];
};

const shortVaccineCode = (id) => {
  if (!id) return 'VX---';
  const raw = String(id).replace(/-/g, '').toUpperCase();
  const head = raw.slice(0, 6);
  const tail = raw.slice(-6);
  return `VX-${/^([0-9A-F])\1{3,}/.test(head) ? tail : head}`;
};

const INITIAL_FORM = {
  tenVacXin: '',
  doiTuong: 'CA_HAI',
  congDung: '',
  cachSuDung: '',
  luuY: ''
};

export default function QuanLyVacXin() {
  const { showToast } = useToast();

  const [vaccines, setVaccines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [doiTuongFilter, setDoiTuongFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingVaccine, setEditingVaccine] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);

  const [selectedVaccine, setSelectedVaccine] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const loadVaccines = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getVaccines();
      if (res.success) {
        setVaccines(Array.isArray(res.data) ? res.data : []);
      } else if (!silent) {
        showToast('Không thể tải danh sách vắc xin: ' + (res.message || ''), 'error');
      }
    } catch (err) {
      if (!silent) {
        showToast('Lỗi kết nối: ' + err.message, 'error');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadVaccines();
  }, [loadVaccines]);

  useRealtimeSync(['medical', 'pets'], () => {
    loadVaccines({ silent: true });
  });

  const filteredVaccines = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return vaccines.filter((v) => {
      const target = v.doiTuong || 'CA_HAI';
      if (doiTuongFilter !== 'ALL' && target !== doiTuongFilter) {
        return false;
      }
      if (!keyword) return true;
      const haystack = [
        shortVaccineCode(v.id),
        v.tenVacXin,
        v.congDung,
        v.cachSuDung,
        v.luuY,
        getDoiTuongMeta(target).label
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [vaccines, searchTerm, doiTuongFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVaccines.length / pageSize));
  const paginatedVaccines = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * pageSize;
    return filteredVaccines.slice(start, start + pageSize);
  }, [filteredVaccines, currentPage, totalPages, pageSize]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setDoiTuongFilter('ALL');
    setCurrentPage(1);
  };

  const handleOpenAdd = () => {
    setEditingVaccine(null);
    setFormData(INITIAL_FORM);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (vaccine) => {
    setEditingVaccine(vaccine);
    setFormData({
      tenVacXin: vaccine.tenVacXin || '',
      doiTuong: vaccine.doiTuong || 'CA_HAI',
      congDung: vaccine.congDung || '',
      cachSuDung: vaccine.cachSuDung || '',
      luuY: vaccine.luuY || ''
    });
    setIsFormModalOpen(true);
  };

  const handleOpenDetail = (vaccine) => {
    setSelectedVaccine(vaccine);
    setIsDetailModalOpen(true);
  };

  const handleOpenDelete = (vaccine) => {
    setSelectedVaccine(vaccine);
    setIsDeleteModalOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.tenVacXin.trim()) {
      showToast('Vui lòng nhập tên vắc xin!', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        tenVacXin: formData.tenVacXin.trim(),
        doiTuong: formData.doiTuong || 'CA_HAI',
        congDung: formData.congDung.trim(),
        cachSuDung: formData.cachSuDung.trim(),
        luuY: formData.luuY.trim()
      };

      const res = editingVaccine
        ? await apiClient.updateVaccine(editingVaccine.id, payload)
        : await apiClient.createVaccine(payload);

      if (res?.success) {
        setIsFormModalOpen(false);
        setEditingVaccine(null);
        await loadVaccines();
        showToast(
          editingVaccine ? 'Cập nhật vắc xin thành công!' : 'Thêm vắc xin mới thành công!',
          'success'
        );
      } else {
        showToast(res?.message || 'Không thể lưu vắc xin', 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedVaccine) return;
    setSubmitting(true);
    try {
      const res = await apiClient.deleteVaccine(selectedVaccine.id);
      if (res?.success) {
        setIsDeleteModalOpen(false);
        setSelectedVaccine(null);
        await loadVaccines();
        showToast('Đã xóa vắc xin thành công!', 'success');
      } else {
        showToast(res?.message || 'Không thể xóa vắc xin (có thể đã được sử dụng trong lịch sử tiêm)', 'error');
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
        title="Quản Lý Vắc Xin"
        icon={Syringe}
        actionLabel="Thêm vắc xin"
        onAction={handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Tìm theo mã, tên vắc xin, công dụng..."
        onReset={handleResetFilters}
      >
        <select
          value={doiTuongFilter}
          onChange={(e) => {
            setDoiTuongFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả đối tượng</option>
          {DOI_TUONG_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner text="Đang tải danh sách vắc xin..." />
      ) : paginatedVaccines.length === 0 ? (
        <EmptyState
          icon={Syringe}
          title="Không tìm thấy vắc xin"
          description="Thử thay đổi từ khóa, bộ lọc đối tượng hoặc thêm vắc xin mới"
          actionLabel="Thêm vắc xin"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã VX</th>
                  <th className="px-4 py-3.5">Tên vắc xin</th>
                  <th className="px-4 py-3.5">Đối tượng</th>
                  <th className="px-4 py-3.5">Công dụng</th>
                  <th className="px-4 py-3.5">Cách sử dụng</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedVaccines.map((vaccine) => {
                  const targetMeta = getDoiTuongMeta(vaccine.doiTuong);
                  return (
                    <tr key={vaccine.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-slate-700" title={vaccine.id}>
                        {shortVaccineCode(vaccine.id)}
                      </td>
                      <td className="px-4 py-3.5 max-w-[240px]">
                        <div className="font-bold text-slate-800 truncate" title={vaccine.tenVacXin}>
                          {vaccine.tenVacXin}
                        </div>
                        {vaccine.luuY && (
                          <div className="text-[11px] text-slate-400 truncate mt-0.5" title={vaccine.luuY}>
                            Lưu ý: {vaccine.luuY}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${targetMeta.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${targetMeta.dot}`} />
                          {targetMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-[260px]">
                        <div className="text-slate-600 truncate" title={vaccine.congDung || ''}>
                          {vaccine.congDung || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 max-w-[220px]">
                        <div className="text-slate-600 truncate" title={vaccine.cachSuDung || ''}>
                          {vaccine.cachSuDung || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(vaccine)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(vaccine)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Chỉnh sửa"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(vaccine)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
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
            currentPage={Math.min(currentPage, totalPages)}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredVaccines.length}
            pageSize={pageSize}
          />
        </div>
      )}

      {/* MODAL THÊM / SỬA VẮC XIN */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={editingVaccine ? 'Cập Nhật Vắc Xin' : 'Thêm Vắc Xin Mới'}
        size="lg"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tên vắc xin *</label>
              <input
                type="text"
                required
                value={formData.tenVacXin}
                onChange={(e) => setFormData({ ...formData, tenVacXin: e.target.value })}
                placeholder="Nhập tên vắc xin"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Đối tượng tiêm *</label>
              <select
                value={formData.doiTuong}
                onChange={(e) => setFormData({ ...formData, doiTuong: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {DOI_TUONG_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Công dụng</label>
            <textarea
              rows="2"
              value={formData.congDung}
              onChange={(e) => setFormData({ ...formData, congDung: e.target.value })}
              placeholder="Nhập công dụng phòng bệnh"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-y"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Cách sử dụng</label>
            <textarea
              rows="2"
              value={formData.cachSuDung}
              onChange={(e) => setFormData({ ...formData, cachSuDung: e.target.value })}
              placeholder="Nhập liều lượng và lịch tiêm nhắc lại"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-y"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lưu ý</label>
            <textarea
              rows="2"
              value={formData.luuY}
              onChange={(e) => setFormData({ ...formData, luuY: e.target.value })}
              placeholder="Nhập lưu ý trước và sau khi tiêm"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg text-xs shadow-xs transition"
            >
              {submitting ? 'Đang lưu...' : (editingVaccine ? 'Lưu thay đổi' : 'Thêm vắc xin')}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL CHI TIẾT VẮC XIN */}
      {selectedVaccine && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Chi Tiết Vắc Xin: ${selectedVaccine.tenVacXin}`}
          size="md"
        >
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-slate-800 text-sm">{selectedVaccine.tenVacXin}</div>
                <div className="font-mono text-[11px] text-slate-500 mt-0.5" title={selectedVaccine.id}>
                  Mã: {shortVaccineCode(selectedVaccine.id)}
                </div>
              </div>
              {(() => {
                const targetMeta = getDoiTuongMeta(selectedVaccine.doiTuong);
                return (
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border whitespace-nowrap ${targetMeta.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${targetMeta.dot}`} />
                    {targetMeta.label}
                  </span>
                );
              })()}
            </div>

            <div className="space-y-1">
              <span className="font-bold text-slate-700">Công dụng</span>
              <p className="p-3 rounded-lg border border-slate-200 bg-white text-slate-700 whitespace-pre-line">
                {selectedVaccine.congDung || 'Chưa cập nhật'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-bold text-slate-700">Cách sử dụng</span>
              <p className="p-3 rounded-lg border border-slate-200 bg-white text-slate-700 whitespace-pre-line">
                {selectedVaccine.cachSuDung || 'Chưa cập nhật'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-bold text-slate-700">Lưu ý</span>
              <p className="p-3 rounded-lg border border-slate-200 bg-white text-slate-700 whitespace-pre-line">
                {selectedVaccine.luuY || 'Không có lưu ý đặc biệt'}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenEdit(selectedVaccine);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg text-white font-semibold text-xs transition"
              >
                Chỉnh sửa
              </button>
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Xóa Vắc Xin"
        message={`Xác nhận xóa vắc xin "${selectedVaccine?.tenVacXin}"?`}
        confirmText="Xóa"
      />
    </div>
  );
}
