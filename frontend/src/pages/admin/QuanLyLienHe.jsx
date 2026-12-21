import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Phone,
  Eye,
  CheckCircle2,
  Trash2,
  Clock,
  User,
  RotateCcw,
  Search
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { useAuth, ROLES } from '../../contexts/XacThucContext';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useToast } from '../../contexts/ThongBaoContext';
import {
  PageHeader,
  StatusBadge,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState
} from '../../components/admin/shared/AdminShared';

function formatDateTimeVN(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function shortContactCode(id) {
  if (!id) return 'LH---';
  return 'LH-' + String(id).replace(/-/g, '').substring(0, 6).toUpperCase();
}

export default function QuanLyLienHe() {
  const { currentUser } = useAuth();
  const { refreshData } = useAdminData();
  const { showToast } = useToast();

  const canDelete = [ROLES.ADMIN, ROLES.QUAN_LY].includes(currentUser?.vaiTro);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;

  const [selectedItem, setSelectedItem] = useState(null);
  const [responseNote, setResponseNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadMessages = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterContactMessages({
        keyword: debouncedSearch || undefined,
        trangThai: statusFilter !== 'ALL' ? statusFilter : undefined,
        page: currentPage - 1,
        size: pageSize,
        sortBy: 'ngayGui',
        sortDirection: 'DESC'
      });
      if (res.success && res.data) {
        setItems(res.data.content || []);
        setTotalPages(Math.max(1, res.data.totalPages || 1));
        setTotalElements(res.data.totalElements || 0);
      } else if (!silent) {
        showToast(res.message || 'Không thể tải danh sách lời nhắn liên hệ', 'error');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [debouncedSearch, statusFilter, currentPage, pageSize, showToast]);

  useEffect(() => {
    loadMessages({ silent: false });
  }, [loadMessages]);

  useRealtimeSync(['contacts'], () => {
    loadMessages({ silent: true });
  });

  const handleOpenDetail = (item) => {
    setSelectedItem(item);
    setResponseNote(item.ghiChuPhanHoi || '');
  };

  const handleUpdateStatus = async (targetStatus) => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const res = await apiClient.updateContactMessageStatus(selectedItem.id, {
        trangThai: targetStatus,
        ghiChuPhanHoi: responseNote.trim()
      });
      if (res.success) {
        showToast(
          targetStatus === 'DA_XU_LY'
            ? 'Đã đánh dấu lời nhắn là Đã xử lý'
            : 'Đã chuyển lại trạng thái Chưa xử lý',
          'success'
        );
        setSelectedItem(res.data || { ...selectedItem, trangThai: targetStatus, ghiChuPhanHoi: responseNote.trim() });
        await Promise.all([loadMessages({ silent: true }), refreshData?.({ silent: true })]);
      } else {
        showToast(res.message || 'Không thể cập nhật trạng thái', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await apiClient.deleteContactMessage(deleteTarget.id);
    if (res.success) {
      showToast('Đã xóa lời nhắn liên hệ', 'success');
      if (selectedItem?.id === deleteTarget.id) setSelectedItem(null);
      setDeleteTarget(null);
      await Promise.all([loadMessages({ silent: true }), refreshData?.({ silent: true })]);
    } else {
      showToast(res.message || 'Không thể xóa lời nhắn', 'error');
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lời Nhắn Liên Hệ"
        icon={Mail}
      />

      <div className="bg-white rounded-xl border border-zinc-200/80 p-3.5 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo họ tên, email, SĐT hoặc nội dung..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:bg-white focus:border-zinc-400 transition"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg text-zinc-700 font-medium focus:outline-none focus:border-zinc-400"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="CHUA_XU_LY">Chưa xử lý</option>
            <option value="DA_XU_LY">Đã xử lý</option>
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg inline-flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-zinc-200/80 p-12 text-center text-sm text-zinc-500">
          Đang tải danh sách lời nhắn liên hệ...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="Chưa có lời nhắn liên hệ nào"
          description="Khi khách hàng gửi lời nhắn ở trang Liên hệ, thông tin sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200/80 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50/90 border-b border-zinc-200/80 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Mã</th>
                  <th className="px-4 py-3">Người gửi</th>
                  <th className="px-4 py-3">Nội dung lời nhắn</th>
                  <th className="px-4 py-3">Thời gian gửi</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {items.map((item) => {
                  const isPending = item.trangThai === 'CHUA_XU_LY';
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-zinc-50/80 ${
                        isPending ? 'bg-amber-50/25 font-semibold text-zinc-900' : 'text-zinc-600'
                      }`}
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-zinc-600">
                        {shortContactCode(item.id)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className={isPending ? 'font-bold text-zinc-950' : 'font-semibold text-zinc-800'}>
                          {item.hoTen}
                        </div>
                        <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {item.email}
                          </span>
                          {item.soDienThoai && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {item.soDienThoai}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 max-w-[340px]">
                        <p className="line-clamp-2 leading-relaxed" title={item.noiDung}>
                          {item.noiDung}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-zinc-500">
                        {formatDateTimeVN(item.ngayGui)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge
                          status={isPending ? 'CHO_XAC_NHAN' : 'HOAN_THANH'}
                          label={isPending ? 'Chưa xử lý' : 'Đã xử lý'}
                        />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(item)}
                            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition"
                            title="Xem chi tiết & xử lý"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Xóa lời nhắn"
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

      {/* MODAL XEM CHI TIẾT & ĐÁNH DẤU XỬ LÝ */}
      <Modal
        isOpen={Boolean(selectedItem)}
        onClose={() => !saving && setSelectedItem(null)}
        title={`Chi Tiết Lời Nhắn ${selectedItem ? shortContactCode(selectedItem.id) : ''}`}
        size="md"
      >
        {selectedItem && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-zinc-400 block text-[11px]">Người gửi</span>
                <strong className="text-zinc-900 inline-flex items-center gap-1 mt-0.5">
                  <User className="w-3.5 h-3.5 text-zinc-500" /> {selectedItem.hoTen}
                </strong>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Trạng thái</span>
                <div className="mt-0.5">
                  <StatusBadge
                    status={selectedItem.trangThai === 'CHUA_XU_LY' ? 'CHO_XAC_NHAN' : 'HOAN_THANH'}
                    label={selectedItem.trangThai === 'CHUA_XU_LY' ? 'Chưa xử lý' : 'Đã xử lý'}
                  />
                </div>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Email</span>
                <a href={`mailto:${selectedItem.email}`} className="font-semibold text-teal-700 hover:underline">
                  {selectedItem.email}
                </a>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Số điện thoại</span>
                {selectedItem.soDienThoai ? (
                  <a href={`tel:${selectedItem.soDienThoai}`} className="font-semibold text-zinc-800 hover:underline">
                    {selectedItem.soDienThoai}
                  </a>
                ) : (
                  <span className="text-zinc-400">—</span>
                )}
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Thời gian gửi</span>
                <span className="text-zinc-700 inline-flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" /> {formatDateTimeVN(selectedItem.ngayGui)}
                </span>
              </div>
              {selectedItem.tenNguoiXuLy && (
                <div>
                  <span className="text-zinc-400 block text-[11px]">Người xử lý</span>
                  <span className="text-zinc-800 font-medium">
                    {selectedItem.tenNguoiXuLy} ({formatDateTimeVN(selectedItem.ngayXuLy)})
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-zinc-700 mb-1.5">Nội dung lời nhắn</label>
              <div className="p-3.5 rounded-xl bg-white border border-zinc-200 text-zinc-800 whitespace-pre-line leading-relaxed">
                {selectedItem.noiDung}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-zinc-700 mb-1.5">Ghi chú phản hồi</label>
              <textarea
                rows="3"
                value={responseNote}
                onChange={(e) => setResponseNote(e.target.value)}
                placeholder="Ghi chú lại nội dung đã liên hệ / phản hồi với khách hàng..."
                className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-zinc-100">
              <button
                type="button"
                disabled={saving}
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium transition"
              >
                Đóng
              </button>
              {selectedItem.trangThai === 'DA_XU_LY' ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateStatus('CHUA_XU_LY')}
                  className="px-4 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Chuyển lại chưa xử lý</span>
                </button>
              ) : null}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleUpdateStatus('DA_XU_LY')}
                className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{saving ? 'Đang lưu...' : (selectedItem.trangThai === 'DA_XU_LY' ? 'Cập nhật ghi chú' : 'Đánh dấu đã xử lý')}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xóa Lời Nhắn Liên Hệ"
        message={`Xác nhận xóa lời nhắn của "${deleteTarget?.hoTen || ''}"?`}
        confirmText="Xóa"
      />
    </div>
  );
}
