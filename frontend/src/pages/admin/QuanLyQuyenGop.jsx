import React, { useState } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useToast } from '../../contexts/ThongBaoContext';
import {
  Heart,
  CheckCircle,
  Eye
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  Pagination,
  EmptyState,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

const INITIAL_CREATE_FORM = {
  hoTen: '',
  soDienThoai: '',
  loaiUngHo: 'TIEN',
  soTien: '',
  phuongThuc: 'TIEN_MAT',
  trangThai: 'DA_XAC_NHAN',
  noiDungUngHo: '',
  ghiChu: ''
};

const PAYMENT_METHOD_LABELS = {
  TIEN_MAT: 'Tiền mặt trực tiếp',
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  NCB: 'Ngân hàng NCB',
  MOMO: 'Ví MoMo',
  VN_PAY: 'VNPay',
  TRUC_TIEP: 'Trao trực tiếp tại trung tâm'
};

const shortDonationCode = (id) => {
  if (!id) return 'QG---';
  return `QG-${String(id).replace(/-/g, '').substring(0, 6).toUpperCase()}`;
};

export default function QuanLyQuyenGop() {
  const { donations, addDonation, confirmDonation, cancelDonation } = useAdminData();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [selectedDonation, setSelectedDonation] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);
  const [submitting, setSubmitting] = useState(false);

  const totalDonations = donations
    .filter(d => d.trangThai === 'DA_XAC_NHAN')
    .reduce((s, d) => s + (d.soTien || 0), 0);
  const pendingCount = donations.filter(d => d.trangThai === 'CHO_XAC_NHAN' || d.trangThai === 'CHO_XAC_NHAN_UH').length;

  const filteredDonations = donations.filter(d => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      shortDonationCode(d.id).toLowerCase().includes(q) ||
      String(d.id || '').toLowerCase().includes(q) ||
      d.nguoiUngHo?.toLowerCase().includes(q) ||
      d.maGiaoDich?.toLowerCase().includes(q) ||
      d.soDienThoai?.includes(q);
    const matchesStatus = filterStatus === 'ALL' || d.trangThai === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredDonations.length / pageSize) || 1;
  const paginatedDonations = filteredDonations.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleOpenDetail = (d) => {
    setSelectedDonation(d);
    setIsDetailModalOpen(true);
  };

  const handleOpenCreate = () => {
    setCreateForm(INITIAL_CREATE_FORM);
    setIsCreateModalOpen(true);
  };

  const handleLoaiUngHoChange = (nextLoai) => {
    setCreateForm((prev) => ({
      ...prev,
      loaiUngHo: nextLoai,
      phuongThuc: nextLoai === 'HIEN_VAT' ? 'TRUC_TIEP' : (prev.phuongThuc === 'TRUC_TIEP' ? 'TIEN_MAT' : prev.phuongThuc)
    }));
  };

  const handleCreateDonation = async (e) => {
    e.preventDefault();
    const hoTen = createForm.hoTen.trim();
    const soDienThoai = createForm.soDienThoai.trim();
    const isTien = createForm.loaiUngHo === 'TIEN';
    const soTienNumber = createForm.soTien !== '' ? Number(createForm.soTien) : null;
    const noiDungUngHo = createForm.noiDungUngHo.trim();
    const ghiChu = createForm.ghiChu.trim();

    if (!hoTen) {
      showToast('Vui lòng nhập tên người ủng hộ.', 'error');
      return;
    }
    if (soDienThoai && !/^(0|\+84)[0-9]{9,10}$/.test(soDienThoai.replace(/[\s.-]/g, ''))) {
      showToast('Số điện thoại không hợp lệ. Vui lòng kiểm tra lại.', 'error');
      return;
    }
    if (isTien && (!soTienNumber || Number.isNaN(soTienNumber) || soTienNumber <= 0)) {
      showToast('Vui lòng nhập số tiền ủng hộ lớn hơn 0.', 'error');
      return;
    }
    if (!isTien && !noiDungUngHo) {
      showToast('Vui lòng nhập mô tả hiện vật ủng hộ.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await addDonation({
        hoTen,
        soDienThoai: soDienThoai || null,
        loaiUngHo: createForm.loaiUngHo,
        soTien: isTien ? soTienNumber : (soTienNumber && soTienNumber > 0 ? soTienNumber : null),
        phuongThuc: createForm.phuongThuc,
        trangThai: createForm.trangThai,
        noiDungUngHo: noiDungUngHo || null,
        ghiChu: ghiChu || null
      });
      if (res?.success) {
        showToast('Đã thêm khoản quyên góp mới thành công!', 'success');
        setIsCreateModalOpen(false);
        setCreateForm(INITIAL_CREATE_FORM);
        setCurrentPage(1);
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể thêm khoản quyên góp'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDonation = async (id) => {
    setSubmitting(true);
    try {
      const res = await confirmDonation(id);
      if (res?.success !== false) {
        showToast('Đã xác nhận khoản ủng hộ!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể xác nhận'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelDonation = async (id) => {
    setSubmitting(true);
    try {
      const res = await cancelDonation(id);
      if (res?.success !== false) {
        showToast('Đã hủy khoản ủng hộ!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể hủy'), 'error');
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
        title="Quản Lý Quyên Góp"
        icon={Heart}
        actionLabel="Thêm quyên góp"
        onAction={handleOpenCreate}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-[13px] font-medium text-zinc-500">Tổng quỹ đã nhận</p>
          <p className="text-2xl font-semibold text-zinc-950 tracking-tight tabular-nums mt-2">{formatCurrency(totalDonations)}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-[13px] font-medium text-zinc-500">Số lượt ủng hộ</p>
          <p className="text-2xl font-semibold text-zinc-950 tracking-tight tabular-nums mt-2">{donations.length} lượt</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-[13px] font-medium text-zinc-500">Chờ đối soát</p>
          <p className="text-2xl font-semibold text-zinc-950 tracking-tight tabular-nums mt-2">{pendingCount} khoản</p>
        </div>
      </div>

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Tìm theo người ủng hộ, mã giao dịch, SĐT..."
      >
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="DA_XAC_NHAN">Đã xác nhận</option>
          <option value="CHO_XAC_NHAN">Chờ đối soát</option>
          <option value="DA_HUY">Đã hủy</option>
        </select>
      </SearchFilterBar>

      {paginatedDonations.length === 0 ? (
        <EmptyState
          title="Không tìm thấy khoản quyên góp"
          description="Chưa có dữ liệu ủng hộ phù hợp với bộ lọc"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã</th>
                  <th className="px-4 py-3.5">Người ủng hộ</th>
                  <th className="px-4 py-3.5">Số tiền</th>
                  <th className="px-4 py-3.5">Mã GD</th>
                  <th className="px-4 py-3.5">Lời nhắn</th>
                  <th className="px-4 py-3.5">Thời gian</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedDonations.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-slate-800" title={d.id}>
                      {shortDonationCode(d.id)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-800">{d.nguoiUngHo}</div>
                      <div className="text-slate-400">{d.soDienThoai || 'Ẩn danh'}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-extrabold text-emerald-700 text-sm">
                      {d.soTien > 0 ? formatCurrency(d.soTien) : (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Hiện vật
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {PAYMENT_METHOD_LABELS[d.maGiaoDich] || d.maGiaoDich || 'Tiền mặt'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 max-w-[180px]">
                      <div className="text-slate-600 truncate" title={d.loiNhan}>
                        {d.loiNhan || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">{d.ngayUngHo}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={d.trangThai} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(d)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg font-semibold flex items-center gap-1 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
                        {d.trangThai !== 'DA_XAC_NHAN' && (
                          <button
                            onClick={() => handleConfirmDonation(d.id)}
                            disabled={submitting}
                            className="p-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg transition disabled:opacity-50"
                            title="Xác nhận"
                          >
                            <CheckCircle className="w-4 h-4" />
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
            totalItems={filteredDonations.length}
          />
        </div>
      )}

      {/* MODAL CHI TIẾT KHOẢN QUYÊN GÓP */}
      {selectedDonation && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Chi Tiết Quyên Góp: ${shortDonationCode(selectedDonation.id)}`}
          size="md"
        >
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="text-slate-500">Số tiền ủng hộ:</span>
                <h3 className="text-xl font-extrabold text-emerald-800">
                  {selectedDonation.soTien > 0 ? formatCurrency(selectedDonation.soTien) : 'Quyên góp hiện vật'}
                </h3>
              </div>
              <StatusBadge status={selectedDonation.trangThai} />
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 text-slate-700 border border-slate-200/60">
              <div className="flex justify-between gap-2">
                <span>Người ủng hộ: <strong>{selectedDonation.nguoiUngHo}</strong></span>
                <span>SĐT: <strong>{selectedDonation.soDienThoai || 'Ẩn danh'}</strong></span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Phương thức: <strong>{PAYMENT_METHOD_LABELS[selectedDonation.maGiaoDich] || selectedDonation.maGiaoDich}</strong></span>
                <span>Thời gian: {selectedDonation.ngayUngHo}</span>
              </div>
              {selectedDonation.tenNguoiXacNhan && (
                <div>
                  <span>Người xác nhận: <strong>{selectedDonation.tenNguoiXacNhan}</strong></span>
                </div>
              )}
            </div>

            {selectedDonation.loiNhan && (
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nội dung / Lời nhắn:</label>
                <div className="p-3 bg-white rounded-xl border border-slate-200 text-slate-700 italic">
                  "{selectedDonation.loiNhan}"
                </div>
              </div>
            )}

            {selectedDonation.ghiChu && (
              <div>
                <label className="font-bold text-slate-700 block mb-1">Ghi chú quản lý:</label>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700">
                  {selectedDonation.ghiChu}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              {selectedDonation.trangThai !== 'DA_XAC_NHAN' ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    handleConfirmDonation(selectedDonation.id);
                    setIsDetailModalOpen(false);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg shadow-xs transition"
                >
                  {submitting ? 'Đang xử lý...' : 'Xác nhận ủng hộ'}
                </button>
              ) : (
                <span className="text-xs text-emerald-700 font-bold">Đã xác nhận</span>
              )}

              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}
      {/* MODAL THÊM KHOẢN QUYÊN GÓP MỚI */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => !submitting && setIsCreateModalOpen(false)}
        title="Thêm Khoản Quyên Góp"
        size="md"
      >
        <form onSubmit={handleCreateDonation} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Người ủng hộ <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={createForm.hoTen}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, hoTen: e.target.value }))}
                placeholder="Nhập tên người ủng hộ"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={createForm.soDienThoai}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, soDienThoai: e.target.value }))}
                placeholder="Nhập số điện thoại"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Loại quyên góp <span className="text-rose-600">*</span>
              </label>
              <select
                value={createForm.loaiUngHo}
                onChange={(e) => handleLoaiUngHoChange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                <option value="TIEN">Ủng hộ tiền</option>
                <option value="HIEN_VAT">Ủng hộ hiện vật</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Phương thức nhận <span className="text-rose-600">*</span>
              </label>
              <select
                value={createForm.phuongThuc}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, phuongThuc: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                {createForm.loaiUngHo === 'TIEN' ? (
                  <>
                    <option value="TIEN_MAT">Tiền mặt trực tiếp</option>
                    <option value="CHUYEN_KHOAN">Chuyển khoản ngân hàng</option>
                    <option value="NCB">Ngân hàng NCB</option>
                    <option value="MOMO">Ví MoMo</option>
                    <option value="VN_PAY">VNPay</option>
                  </>
                ) : (
                  <option value="TRUC_TIEP">Trao trực tiếp tại trung tâm</option>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {createForm.loaiUngHo === 'TIEN' ? (
                  <>Số tiền (VNĐ) <span className="text-rose-600">*</span></>
                ) : (
                  'Giá trị ước tính (VNĐ)'
                )}
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={createForm.soTien}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, soTien: e.target.value }))}
                placeholder="Nhập số tiền"
                required={createForm.loaiUngHo === 'TIEN'}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Trạng thái ghi nhận
              </label>
              <select
                value={createForm.trangThai}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, trangThai: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                <option value="DA_XAC_NHAN">Đã xác nhận</option>
                <option value="CHO_XAC_NHAN">Chờ đối soát</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {createForm.loaiUngHo === 'HIEN_VAT' ? (
                <>Mô tả hiện vật ủng hộ <span className="text-rose-600">*</span></>
              ) : (
                'Lời nhắn ủng hộ'
              )}
            </label>
            <textarea
              rows={3}
              value={createForm.noiDungUngHo}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, noiDungUngHo: e.target.value }))}
              placeholder={
                createForm.loaiUngHo === 'HIEN_VAT'
                  ? 'Nhập danh sách và số lượng hiện vật ủng hộ'
                  : 'Nhập lời nhắn của người ủng hộ'
              }
              required={createForm.loaiUngHo === 'HIEN_VAT'}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ghi chú quản lý
            </label>
            <input
              type="text"
              value={createForm.ghiChu}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, ghiChu: e.target.value }))}
              placeholder="Nhập ghi chú nội bộ"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-lg shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : 'Lưu khoản quyên góp'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
