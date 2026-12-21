import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../../contexts/ThongBaoContext';
import { validateEmail, validatePhone } from '../../utils/kiemTraHopLe';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  UserCheck,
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

const STAFF_ROLE_CODES = ['NHAN_VIEN_CUU_TRO', 'NHAN_VIEN_CUA_HANG', 'QUAN_LY', 'ADMIN'];

const ROLE_COLORS = {
  ADMIN: '#dc2626',
  QUAN_LY: '#4f46e5',
  NHAN_VIEN_CUU_TRO: '#059669',
  NHAN_VIEN_CUA_HANG: '#d97706'
};

export default function QuanLyNhanVien() {
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [staffList, setStaffList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const [roleOptions, setRoleOptions] = useState([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [detailStaff, setDetailStaff] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    tenDangNhap: '',
    hoTen: '',
    email: '',
    soDienThoai: '',
    vaiTro: 'NHAN_VIEN_CUU_TRO',
    boPhan: 'Đội Cứu Trợ Hiện Trường'
  });

  // Load role options from Backend
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await apiClient.getTuyChon('vai-tro');
        if (res.success && Array.isArray(res.data)) {
          // Filter to only staff roles
          const staffRoles = res.data.filter(r => STAFF_ROLE_CODES.includes(r.code));
          setRoleOptions(staffRoles.length > 0 ? staffRoles : res.data);
        }
      } catch (err) {
        console.error('Failed to load role options', err);
      }
    };
    loadRoles();
  }, []);

  // Fetch paginated & filtered staff from Backend
  const fetchStaff = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      let ttParam = undefined;
      if (filterStatus === 'ACTIVE') ttParam = true;
      else if (filterStatus === 'LOCKED') ttParam = false;

      const res = await apiClient.getFilterUsers({
        keyword: searchTerm.trim() || undefined,
        vaiTro: filterRole !== 'ALL' ? filterRole : undefined,
        vaiTros: filterRole === 'ALL' ? STAFF_ROLE_CODES : undefined,
        trangThai: ttParam,
        page: currentPage - 1,
        size: pageSize
      });

      if (res.success && res.data) {
        setStaffList(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setStaffList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (err) {
      if (!silent) {
        setStaffList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterRole, filterStatus, currentPage, pageSize]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  useRealtimeSync(['users'], () => {
    fetchStaff({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterRole('ALL');
    setFilterStatus('ALL');
    setCurrentPage(1);
  };

  const getRoleLabel = (code) => {
    const found = roleOptions.find(r => r.code === code);
    return found ? found.label : code;
  };

  const handleOpenAdd = () => {
    setFormData({
      tenDangNhap: '',
      hoTen: '',
      email: '',
      soDienThoai: '',
      vaiTro: 'NHAN_VIEN_CUU_TRO',
      boPhan: 'Đội Cứu Trợ Hiện Trường'
    });
    setIsAddModalOpen(true);
  };

  const handleRoleChange = (role) => {
    let boPhan = 'Ban Vận Hành';
    if (role === 'NHAN_VIEN_CUU_TRO') boPhan = 'Đội Cứu Trợ Hiện Trường';
    else if (role === 'NHAN_VIEN_CUA_HANG') boPhan = 'Cửa Hàng & Kho Vận';
    else if (role === 'QUAN_LY') boPhan = 'Ban Quản Lý';
    else if (role === 'ADMIN') boPhan = 'Ban Giám Đốc';

    setFormData(prev => ({
      ...prev,
      vaiTro: role,
      boPhan
    }));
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
        vaiTro: formData.vaiTro || 'NHAN_VIEN_CUU_TRO'
      });
      if (res?.success !== false) {
        setIsAddModalOpen(false);
        showToast('Thêm nhân viên thành công!', 'success');
        fetchStaff();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể thêm nhân viên'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedStaff) return;
    setSubmitting(true);
    try {
      const res = await apiClient.deleteUser(selectedStaff.id);
      if (res?.success !== false) {
        setIsDeleteModalOpen(false);
        setSelectedStaff(null);
        showToast('Đã xóa nhân viên!', 'success');
        fetchStaff();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xóa nhân viên'), 'error');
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
        title="Quản Lý Nhân Viên"
        icon={UserCheck}
        actionLabel="Thêm nhân viên"
        onAction={handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo họ tên, tài khoản hoặc SĐT..."
        onReset={handleResetFilter}
      >
        <select
          value={filterRole}
          onChange={(e) => { setFilterRole(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none"
        >
          <option value="ALL">Tất cả vai trò</option>
          {roleOptions.map((r) => (
            <option key={r.code} value={r.code}>{r.label}</option>
          ))}
        </select>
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
      ) : staffList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy nhân viên"
          description="Chưa có nhân sự phù hợp với bộ lọc"
          actionLabel="Thêm nhân viên"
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
                  <th className="px-4 py-3.5">Liên hệ</th>
                  <th className="px-4 py-3.5">Vai trò</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {staffList.map((s) => {
                  const roleColor = ROLE_COLORS[s.vaiTro] || '#059669';
                  const roleLabel = getRoleLabel(s.vaiTro);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3.5 whitespace-nowrap font-bold text-slate-800">{s.hoTen}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-slate-600">@{s.tenDangNhap}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="text-slate-700">{s.soDienThoai}</div>
                        <div className="text-slate-400 truncate max-w-[180px]" title={s.email}>{s.email}</div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
                          style={{
                            color: roleColor,
                            borderColor: `${roleColor}40`,
                            backgroundColor: `${roleColor}10`
                          }}
                        >
                          {roleLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {s.trangThai !== false ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle className="w-3 h-3" />
                            Hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                            <XCircle className="w-3 h-3" />
                            Đang khóa
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setDetailStaff(s)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { setSelectedStaff(s); setIsDeleteModalOpen(true); }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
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
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalElements}
            pageSize={pageSize}
          />
        </div>
      )}

      {/* MODAL CHI TIẾT NHÂN VIÊN */}
      {detailStaff && (
        <Modal
          isOpen={Boolean(detailStaff)}
          onClose={() => setDetailStaff(null)}
          title={`Thông Tin Nhân Viên: ${detailStaff.hoTen}`}
          size="md"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã nhân viên:</span>
                <strong className="text-slate-800 font-mono">{detailStaff.id}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Họ tên:</span>
                <strong className="text-slate-800">{detailStaff.hoTen}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tài khoản:</span>
                <strong className="text-slate-800 font-mono">@{detailStaff.tenDangNhap}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vai trò:</span>
                <strong className="text-emerald-700">{getRoleLabel(detailStaff.vaiTro)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số điện thoại:</span>
                <strong className="text-slate-800">{detailStaff.soDienThoai}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email:</span>
                <strong className="text-slate-800">{detailStaff.email || '—'}</strong>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailStaff(null)}
                className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-semibold"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL THÊM NHÂN VIÊN */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Thêm Nhân Viên"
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
                placeholder="Nhập họ và tên"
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

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vai trò *</label>
              <select
                value={formData.vaiTro}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {roleOptions.map((r) => (
                  <option key={r.code} value={r.code}>{r.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bộ phận</label>
              <input
                type="text"
                value={formData.boPhan}
                onChange={(e) => setFormData({ ...formData, boPhan: e.target.value })}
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
              {submitting ? 'Đang lưu...' : 'Thêm nhân viên'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xóa Nhân Viên"
        message={`Xác nhận xóa nhân viên "${selectedStaff?.hoTen}"?`}
        confirmText="Xóa"
      />
    </div>
  );
}
