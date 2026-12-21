import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  Users,
  CheckCircle,
  XCircle,
  Trash2,
  Lock,
  Unlock,
  Eye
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

export default function QuanLyNguoiDung() {
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [usersList, setUsersList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const [roleOptions, setRoleOptions] = useState([]);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [detailUser, setDetailUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Load role options from Backend
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await apiClient.getTuyChon('vai-tro');
        if (res.success && Array.isArray(res.data)) {
          setRoleOptions(res.data);
        }
      } catch (err) {
        console.error('Failed to load role options', err);
      }
    };
    loadRoles();
  }, []);

  // Fetch paginated & filtered users from Backend
  const fetchUsers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      let ttParam = undefined;
      if (filterStatus === 'ACTIVE') ttParam = true;
      else if (filterStatus === 'LOCKED') ttParam = false;

      const res = await apiClient.getFilterUsers({
        keyword: searchTerm.trim() || undefined,
        vaiTro: filterRole !== 'ALL' ? filterRole : undefined,
        trangThai: ttParam,
        page: currentPage - 1,
        size: pageSize
      });

      if (res.success && res.data) {
        setUsersList(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        setUsersList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (err) {
      if (!silent) {
        setUsersList([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterRole, filterStatus, currentPage, pageSize]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useRealtimeSync(['users'], () => {
    fetchUsers({ silent: true });
  });

  const handleResetFilter = () => {
    setSearchTerm('');
    setFilterRole('ALL');
    setFilterStatus('ALL');
    setCurrentPage(1);
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      const res = await apiClient.updateUser(userId, { trangThai: !currentStatus });
      if (res?.success !== false) {
        showToast(currentStatus ? 'Đã khóa tài khoản!' : 'Đã kích hoạt tài khoản!', 'success');
        fetchUsers();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật trạng thái'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      const res = await apiClient.deleteUser(selectedUser.id);
      if (res?.success !== false) {
        setIsDeleteModalOpen(false);
        setSelectedUser(null);
        showToast('Đã xóa tài khoản người dùng!', 'success');
        fetchUsers();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xóa tài khoản'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleLabel = (roleCode) => {
    const found = roleOptions.find(r => r.code === roleCode);
    return found ? found.label : roleCode;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản Lý Người Dùng"
        icon={Users}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo họ tên, tài khoản, email hoặc SĐT..."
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
      ) : usersList.length === 0 ? (
        <EmptyState
          title="Không tìm thấy người dùng"
          description="Chưa có tài khoản phù hợp với bộ lọc"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Họ tên</th>
                  <th className="px-4 py-3.5">Tài khoản</th>
                  <th className="px-4 py-3.5">Vai trò</th>
                  <th className="px-4 py-3.5">Liên hệ</th>
                  <th className="px-4 py-3.5">Địa chỉ</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap font-bold text-slate-800">{u.hoTen}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono text-slate-600">{u.tenDangNhap}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                        {getRoleLabel(u.vaiTro)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-slate-700">{u.email}</div>
                      <div className="text-slate-400">{u.soDienThoai}</div>
                    </td>
                    <td className="px-4 py-3.5 max-w-[200px]">
                      <div className="text-slate-600 truncate" title={u.diaChi}>
                        {u.diaChi || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {u.trangThai ? (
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
                          onClick={() => setDetailUser(u)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(u.id, u.trangThai)}
                          className={`p-1.5 rounded-lg transition ${
                            u.trangThai
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={u.trangThai ? 'Khóa tài khoản' : 'Kích hoạt'}
                        >
                          {u.trangThai ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => { setSelectedUser(u); setIsDeleteModalOpen(true); }}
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

      {detailUser && (
        <Modal
          isOpen={Boolean(detailUser)}
          onClose={() => setDetailUser(null)}
          title={`Thông Tin Người Dùng: ${detailUser.hoTen}`}
          size="md"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã người dùng:</span>
                <strong className="text-slate-800">{detailUser.id}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Họ tên:</span>
                <strong className="text-slate-800">{detailUser.hoTen}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tài khoản:</span>
                <strong className="text-slate-800 font-mono">{detailUser.tenDangNhap}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vai trò:</span>
                <strong className="text-slate-800">{getRoleLabel(detailUser.vaiTro)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email:</span>
                <strong className="text-slate-800">{detailUser.email || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số điện thoại:</span>
                <strong className="text-slate-800">{detailUser.soDienThoai || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Địa chỉ:</span>
                <strong className="text-slate-800 text-right ml-4">{detailUser.diaChi || '—'}</strong>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailUser(null)}
                className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-semibold"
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
        title="Xóa Tài Khoản"
        message={`Xác nhận xóa tài khoản "${selectedUser?.hoTen}" (${selectedUser?.tenDangNhap})?`}
        confirmText="Xóa"
      />
    </div>
  );
}
