import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../../contexts/ThongBaoContext';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Award,
  Trash2,
  Eye,
  CheckCircle,
  XCircle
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

export default function QuanLyBacSiThuY() {
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [vetsList, setVetsList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [detailVet, setDetailVet] = useState(null);
  const [selectedVet, setSelectedVet] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    tenDangNhap: '',
    hoTen: '',
    email: '',
    soDienThoai: '',
    diaChi: '',
    soChungChi: 'CCH-TY-ĐN-' + Math.floor(1000 + Math.random() * 9000),
    chuyenKhoa: 'Đa khoa & Ngoại khoa thú y',
    phongKham: 'Phòng Y Tế PetUp Trung Tâm'
  });

  // Fetch paginated & filtered vets from Backend
  const fetchVets = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      let ttParam = undefined;
      if (filterStatus === 'ACTIVE') ttParam = true;
      else if (filterStatus === 'LOCKED') ttParam = false;

      const res = await apiClient.getFilterUsers({
        keyword: searchTerm.trim() || undefined,
        vaiTro: 'BAC_SI_THU_Y',
        trangThai: ttParam,
        page: currentPage - 1,
        size: pageSize
      });

      if (res.success && res.data) {
        setVetsList(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setVetsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (err) {
      if (!silent) {
        setVetsList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterStatus, currentPage, pageSize]);

  useEffect(() => {
    fetchVets();
  }, [fetchVets]);

  useRealtimeSync(['users'], () => {
    fetchVets({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
    setCurrentPage(1);
  };

  const handleOpenAdd = () => {
    setFormData({
      tenDangNhap: '',
      hoTen: '',
      email: '',
      soDienThoai: '',
      diaChi: '',
      soChungChi: '',
      chuyenKhoa: '',
      phongKham: ''
    });
    setIsAddModalOpen(true);
  };

  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    const emailErr = validateEmail(formData.email, { required: true });
    if (emailErr) {
      showToast(emailErr, 'error');
      return;
    }
    const phoneErr = validatePhone(formData.soDienThoai, { required: false });
    if (phoneErr) {
      showToast(phoneErr, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.createUser({
        tenDangNhap: formData.tenDangNhap,
        matKhau: '123456',
        hoTen: formData.hoTen,
        email: formData.email,
        soDienThoai: formData.soDienThoai,
        diaChi: formData.diaChi || formData.phongKham,
        vaiTro: 'BAC_SI_THU_Y'
      });
      if (res?.success !== false) {
        setIsAddModalOpen(false);
        showToast('Thêm bác sĩ thú y thành công!', 'success');
        fetchVets();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể thêm bác sĩ'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedVet) return;
    setSubmitting(true);
    try {
      const res = await apiClient.deleteUser(selectedVet.id);
      if (res?.success !== false) {
        setIsDeleteModalOpen(false);
        setSelectedVet(null);
        showToast('Đã xóa bác sĩ thú y!', 'success');
        fetchVets();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xóa bác sĩ'), 'error');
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
        title="Quản Lý Bác Sĩ Thú Y"
        icon={Award}
        actionLabel="Thêm bác sĩ"
        onAction={handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo họ tên, tài khoản hoặc SĐT..."
        onReset={handleResetFilter}
      >
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đang khóa</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner />
      ) : vetsList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy bác sĩ thú y"
          description="Chưa có bác sĩ phù hợp với bộ lọc"
          actionLabel="Thêm bác sĩ"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Họ tên</th>
                  <th className="px-4 py-3.5">Tài khoản</th>
                  <th className="px-4 py-3.5">Chứng chỉ / Chuyên môn</th>
                  <th className="px-4 py-3.5">Liên hệ</th>
                  <th className="px-4 py-3.5">Địa chỉ / Cơ sở</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {vetsList.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap font-bold text-slate-800">{v.hoTen}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono text-slate-600">@{v.tenDangNhap}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                        {v.soChungChi || 'Bác sĩ Thú y'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-slate-700">{v.soDienThoai}</div>
                      <div className="text-slate-400 truncate max-w-[160px]" title={v.email}>{v.email || '—'}</div>
                    </td>
                    <td className="px-4 py-3.5 max-w-[200px]">
                      <div className="text-slate-600 truncate" title={v.diaChi}>
                        {v.diaChi || 'Phòng khám PetUp'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {v.trangThai !== false ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle className="w-3 h-3" />
                          Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
                          <XCircle className="w-3 h-3" />
                          Đang khóa
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetailVet(v)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                          title="Chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedVet(v); setIsDeleteModalOpen(true); }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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

      {/* MODAL CHI TIẾT BÁC SĨ */}
      {detailVet && (
        <Modal
          isOpen={Boolean(detailVet)}
          onClose={() => setDetailVet(null)}
          title={`Thông Tin Bác Sĩ: ${detailVet.hoTen}`}
          size="md"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã bác sĩ:</span>
                <strong className="text-slate-800 font-mono">{detailVet.id}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Họ tên:</span>
                <strong className="text-slate-800">{detailVet.hoTen}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tài khoản:</span>
                <strong className="text-slate-800 font-mono">@{detailVet.tenDangNhap}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số chứng chỉ:</span>
                <strong className="text-purple-700">{detailVet.soChungChi || 'Bác sĩ Thú y'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số điện thoại:</span>
                <strong className="text-slate-800">{detailVet.soDienThoai}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email:</span>
                <strong className="text-slate-800">{detailVet.email || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Địa chỉ / Cơ sở:</span>
                <strong className="text-slate-800 text-right ml-4">{detailVet.diaChi || 'Phòng khám PetUp'}</strong>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailVet(null)}
                className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-semibold"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL THÊM BÁC SĨ THÚ Y */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Thêm Bác Sĩ Thú Y"
        size="md"
      >
        <form onSubmit={handleSubmitAdd} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Họ tên *</label>
              <input
                type="text"
                required
                value={formData.hoTen}
                onChange={(e) => setFormData({ ...formData, hoTen: e.target.value })}
                placeholder="Nhập họ và tên bác sĩ"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tài khoản *</label>
              <input
                type="text"
                required
                value={formData.tenDangNhap}
                onChange={(e) => setFormData({ ...formData, tenDangNhap: e.target.value })}
                placeholder="Nhập tên đăng nhập"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Số điện thoại *</label>
              <input
                type="text"
                required
                value={formData.soDienThoai}
                onChange={(e) => setFormData({ ...formData, soDienThoai: e.target.value })}
                placeholder="Nhập số điện thoại"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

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

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Phòng khám / Địa chỉ</label>
              <input
                type="text"
                value={formData.diaChi}
                onChange={(e) => setFormData({ ...formData, diaChi: e.target.value })}
                placeholder="Nhập địa chỉ phòng khám"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium text-xs"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg text-xs shadow-xs transition"
            >
              {submitting ? 'Đang lưu...' : 'Thêm bác sĩ'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xóa Bác Sĩ Thú Y"
        message={`Xác nhận xóa bác sĩ "${selectedVet?.hoTen}"?`}
        confirmText="Xóa"
      />
    </div>
  );
}
