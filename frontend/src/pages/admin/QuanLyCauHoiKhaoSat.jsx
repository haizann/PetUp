import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import {
  HelpCircle,
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Power,
  PowerOff,
  Camera,
  CheckCircle2,
  ListChecks,
  FileText,
  AlignLeft,
  CheckSquare,
  ToggleLeft,
  X,
  Loader2,
  Eye
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState
} from '../../components/admin/shared/AdminShared';

export const QUESTION_TYPES = [
  { value: 'TEXT', label: 'Văn bản ngắn', icon: FileText, badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  { value: 'TEXTAREA', label: 'Văn bản dài', icon: AlignLeft, badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'SINGLE_CHOICE', label: 'Chọn một', icon: ListChecks, badgeClass: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'MULTIPLE_CHOICE', label: 'Chọn nhiều', icon: CheckSquare, badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'YES_NO', label: 'Có / Không', icon: ToggleLeft, badgeClass: 'bg-teal-50 text-teal-700 border-teal-200' }
];

export function getQuestionTypeMeta(type) {
  return QUESTION_TYPES.find(t => t.value === type) || {
    value: type,
    label: type || 'Khác',
    icon: FileText,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  };
}

export default function QuanLyCauHoiKhaoSat() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const canManage = currentUser?.vaiTro === 'ADMIN' || currentUser?.vaiTro === 'QUAN_LY';

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Dynamic Options from Backend
  const [typeOptions, setTypeOptions] = useState([]);

  useEffect(() => {
    const loadTypes = async () => {
      try {
        const res = await apiClient.getDistinctSurveyQuestionTypes();
        if (res.success) setTypeOptions(res.data || []);
      } catch (err) {
        console.error('Lỗi khi tải danh sách loại câu hỏi:', err);
      }
    };
    loadTypes();
  }, []);

  const loadQuestions = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      let statusParam = undefined;
      if (filterStatus === 'ACTIVE' || filterStatus === 'true') statusParam = true;
      else if (filterStatus === 'INACTIVE' || filterStatus === 'false') statusParam = false;

      const res = await apiClient.getFilterSurveyQuestions({
        keyword: searchTerm.trim() || undefined,
        loaiCauHoi: filterType !== 'ALL' ? filterType : undefined,
        trangThai: statusParam,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        setQuestions(Array.isArray(res.data.content) ? res.data.content : []);
        setTotalElements(res.data.totalElements || 0);
        setTotalPages(res.data.totalPages || 1);
        setLoadError(null);
      } else if (!silent) {
        setQuestions([]);
        setTotalElements(0);
        setTotalPages(1);
        setLoadError(res.message || 'Không thể tải danh sách câu hỏi khảo sát');
      }
    } catch (e) {
      console.error('Lỗi kết nối khi tải câu hỏi khảo sát:', e);
      if (!silent) {
        setQuestions([]);
        setTotalElements(0);
        setTotalPages(1);
        setLoadError('Lỗi kết nối: ' + e.message);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchTerm, filterType, filterStatus, currentPage, pageSize]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useRealtimeSync(['surveys'], () => {
    loadQuestions({ silent: true });
  });

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterType('ALL');
    setFilterStatus('ALL');
    setCurrentPage(1);
  };

  // Add / Edit / Detail Modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [detailQuestion, setDetailQuestion] = useState(null);

  // Confirm Deactivate / Delete Modal state
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    mode: null,
    question: null
  });

  // Form state
  const [formData, setFormData] = useState({
    noiDung: '',
    loaiCauHoi: 'TEXT',
    thuTu: 1,
    batBuoc: true,
    yeuCauMinhChung: false,
    batBuocMinhChung: false,
    trangThai: true,
    phuongAnTraLoi: ['', '']
  });

  const isChoiceQuestion = formData.loaiCauHoi === 'SINGLE_CHOICE' || formData.loaiCauHoi === 'MULTIPLE_CHOICE';

  const handleOpenAdd = () => {
    const maxOrder = questions.reduce((max, q) => Math.max(max, Number(q.thuTu) || 0), 0);
    setEditingQuestion(null);
    setFormData({
      noiDung: '',
      loaiCauHoi: 'TEXT',
      thuTu: maxOrder + 1,
      batBuoc: true,
      yeuCauMinhChung: false,
      batBuocMinhChung: false,
      trangThai: true,
      phuongAnTraLoi: ['Phương án 1', 'Phương án 2']
    });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (q) => {
    setEditingQuestion(q);
    const hasImageReq = Boolean(q.batBuocMinhChung);
    const existingOptions = Array.isArray(q.phuongAnTraLoi) && q.phuongAnTraLoi.length > 0
      ? [...q.phuongAnTraLoi]
      : ['Phương án 1', 'Phương án 2'];

    setFormData({
      noiDung: q.noiDung || '',
      loaiCauHoi: q.loaiCauHoi || 'TEXT',
      thuTu: q.thuTu || 1,
      batBuoc: q.batBuoc !== false,
      yeuCauMinhChung: hasImageReq,
      batBuocMinhChung: hasImageReq,
      trangThai: q.trangThai !== false,
      phuongAnTraLoi: existingOptions
    });
    setIsFormModalOpen(true);
  };

  const handleToggleYeuCauMinhChung = (checked) => {
    setFormData(prev => ({
      ...prev,
      yeuCauMinhChung: checked,
      batBuocMinhChung: checked ? true : false
    }));
  };

  const handleOptionChange = (index, value) => {
    setFormData(prev => {
      const next = [...prev.phuongAnTraLoi];
      next[index] = value;
      return { ...prev, phuongAnTraLoi: next };
    });
  };

  const handleAddOption = () => {
    setFormData(prev => ({
      ...prev,
      phuongAnTraLoi: [...prev.phuongAnTraLoi, '']
    }));
  };

  const handleRemoveOption = (index) => {
    const optValue = formData.phuongAnTraLoi[index];
    const usedOptions = editingQuestion?.phuongAnDaSuDung || [];
    if (usedOptions.some(u => u.toLowerCase() === String(optValue || '').trim().toLowerCase())) {
      showToast(`Phương án "${optValue}" đã được sử dụng, không thể xóa!`, 'warning');
      return;
    }
    if (formData.phuongAnTraLoi.length <= 2) {
      showToast('Cần tối thiểu 2 phương án trả lời!', 'warning');
      return;
    }
    setFormData(prev => ({
      ...prev,
      phuongAnTraLoi: prev.phuongAnTraLoi.filter((_, i) => i !== index)
    }));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!canManage) {
      showToast('Bạn không có quyền chỉnh sửa câu hỏi khảo sát!', 'error');
      return;
    }

    if (!formData.noiDung.trim()) {
      showToast('Vui lòng nhập nội dung câu hỏi!', 'warning');
      return;
    }

    let cleanedOptions = [];
    if (isChoiceQuestion) {
      cleanedOptions = formData.phuongAnTraLoi.map(o => o.trim()).filter(Boolean);
      if (cleanedOptions.length < 2) {
        showToast('Vui lòng nhập ít nhất 2 phương án trả lời!', 'warning');
        return;
      }
    }

    const payload = {
      noiDung: formData.noiDung.trim(),
      loaiCauHoi: formData.loaiCauHoi,
      thuTu: Number(formData.thuTu) || 1,
      batBuoc: Boolean(formData.batBuoc),
      batBuocMinhChung: formData.yeuCauMinhChung ? Boolean(formData.batBuocMinhChung) : false,
      trangThai: Boolean(formData.trangThai),
      phuongAnTraLoi: isChoiceQuestion ? cleanedOptions : []
    };

    setSubmitting(true);
    try {
      const res = editingQuestion
        ? await apiClient.updateSurveyQuestion(editingQuestion.id, payload)
        : await apiClient.createSurveyQuestion(payload);

      if (res.success) {
        showToast(
          editingQuestion ? 'Cập nhật câu hỏi thành công!' : 'Thêm câu hỏi thành công!',
          'success'
        );
        setIsFormModalOpen(false);
        setEditingQuestion(null);
        await loadQuestions();
      } else {
        showToast(res.message || 'Không thể lưu câu hỏi khảo sát', 'error');
      }
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveQuestion = async (q, direction) => {
    if (!canManage || reordering) return;
    const sorted = [...questions].sort((a, b) => (a.thuTu || 0) - (b.thuTu || 0));
    const idx = sorted.findIndex(item => item.id === q.id);
    if (idx < 0) return;
    const targetIdx = direction === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;

    const temp = sorted[idx];
    sorted[idx] = sorted[targetIdx];
    sorted[targetIdx] = temp;

    const reorderItems = sorted.map((item, i) => ({
      id: item.id,
      thuTu: i + 1
    }));

    setReordering(true);
    try {
      const res = await apiClient.reorderSurveyQuestions(reorderItems);
      if (res.success) {
        setQuestions(res.data || []);
        showToast('Đã cập nhật thứ tự câu hỏi!', 'success');
      } else {
        showToast(res.message || 'Không thể cập nhật thứ tự câu hỏi', 'error');
      }
    } catch (err) {
      showToast('Lỗi sắp xếp: ' + err.message, 'error');
    } finally {
      setReordering(false);
    }
  };

  const handleOpenToggleStatus = (q) => {
    setConfirmState({
      isOpen: true,
      mode: 'TOGGLE_STATUS',
      question: q
    });
  };

  const handleOpenDelete = (q) => {
    setConfirmState({
      isOpen: true,
      mode: 'DELETE',
      question: q
    });
  };

  const handleConfirmAction = async () => {
    const { mode, question } = confirmState;
    if (!question) return;

    setSubmitting(true);
    try {
      if (mode === 'DELETE') {
        const res = await apiClient.deleteSurveyQuestion(question.id);
        if (res.success) {
          showToast('Đã xóa câu hỏi khảo sát!', 'success');
          setConfirmState({ isOpen: false, mode: null, question: null });
          await loadQuestions();
        } else {
          showToast(res.message || 'Không thể xóa câu hỏi', 'error');
        }
      } else if (mode === 'TOGGLE_STATUS') {
        const nextStatus = !question.trangThai;
        const res = await apiClient.toggleSurveyQuestionStatus(question.id, nextStatus);
        if (res.success) {
          showToast(
            nextStatus ? 'Đã kích hoạt câu hỏi!' : 'Đã ngừng hoạt động câu hỏi!',
            'success'
          );
          setConfirmState({ isOpen: false, mode: null, question: null });
          await loadQuestions();
        } else {
          showToast(res.message || 'Không thể thay đổi trạng thái', 'error');
        }
      }
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const shortCode = (id) => {
    if (!id) return 'CH---';
    const str = String(id).replace(/-/g, '').toUpperCase();
    return 'CH-' + str.substring(0, 6);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Câu Hỏi Khảo Sát Nhận Nuôi"
        icon={HelpCircle}
        actionLabel={canManage ? 'Thêm câu hỏi' : undefined}
        onAction={canManage ? handleOpenAdd : undefined}
      />

      <SearchFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Tìm theo nội dung hoặc mã câu hỏi..."
      >
        <select
          value={filterType}
          onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả loại</option>
          {QUESTION_TYPES.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>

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
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-sm font-medium text-slate-600">Đang tải câu hỏi khảo sát...</span>
        </div>
      ) : loadError ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={loadQuestions}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Thử lại
          </button>
        </div>
      ) : questions.length === 0 ? (
        <EmptyState
          title="Không tìm thấy câu hỏi khảo sát"
          description="Chưa có câu hỏi phù hợp với bộ lọc"
          actionLabel={canManage ? 'Thêm câu hỏi' : undefined}
          onAction={canManage ? handleOpenAdd : undefined}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Thứ tự</th>
                  <th className="px-4 py-3.5">Mã</th>
                  <th className="px-4 py-3.5">Nội dung câu hỏi</th>
                  <th className="px-4 py-3.5">Loại</th>
                  <th className="px-4 py-3.5 text-center">Bắt buộc</th>
                  <th className="px-4 py-3.5 text-center">Minh chứng</th>
                  <th className="px-4 py-3.5 text-center">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {questions.map((q) => {
                  const typeMeta = getQuestionTypeMeta(q.loaiCauHoi);
                  const TypeIcon = typeMeta.icon;
                  const sortedAll = [...questions].sort((a, b) => (a.thuTu || 0) - (b.thuTu || 0));
                  const isFirst = sortedAll[0]?.id === q.id;
                  const isLast = sortedAll[sortedAll.length - 1]?.id === q.id;

                  return (
                    <tr
                      key={q.id}
                      className={`hover:bg-slate-50/80 transition ${!q.trangThai ? 'bg-slate-50/50 opacity-75' : ''}`}
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold flex items-center justify-center">
                            {q.thuTu}
                          </span>
                          {canManage && (
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                disabled={isFirst || reordering}
                                onClick={() => handleMoveQuestion(q, 'UP')}
                                className="p-0.5 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 transition"
                                title="Lên"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isLast || reordering}
                                onClick={() => handleMoveQuestion(q, 'DOWN')}
                                className="p-0.5 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 transition"
                                title="Xuống"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-slate-700" title={q.id}>
                        {shortCode(q.id)}
                      </td>

                      <td className="px-4 py-3.5 max-w-[320px]">
                        <div className="font-bold text-slate-800 truncate" title={q.noiDung}>
                          {q.noiDung}
                        </div>
                        {Array.isArray(q.phuongAnTraLoi) && q.phuongAnTraLoi.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {q.phuongAnTraLoi.slice(0, 3).map((opt, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 text-[11px] truncate max-w-[120px]"
                                title={opt}
                              >
                                {opt}
                              </span>
                            ))}
                            {q.phuongAnTraLoi.length > 3 && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[11px]">
                                +{q.phuongAnTraLoi.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${typeMeta.badgeClass}`}>
                          <TypeIcon className="w-3.5 h-3.5" />
                          <span>{typeMeta.label}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-center">
                        {q.batBuoc ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">
                            Bắt buộc
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium text-[11px]">
                            Tùy chọn
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-center">
                        {q.batBuocMinhChung ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[11px]">
                            <Camera className="w-3 h-3 text-amber-600" />
                            <span>Bắt buộc</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-center">
                        {q.trangThai ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Hoạt động</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold text-[11px]">
                            <PowerOff className="w-3 h-3" />
                            <span>Đã tắt</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailQuestion(q)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(q)}
                                className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                                title="Sửa"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenToggleStatus(q)}
                                className={`p-1.5 rounded-lg transition ${
                                  q.trangThai
                                    ? 'text-amber-600 hover:bg-amber-50'
                                    : 'text-emerald-600 hover:bg-emerald-50'
                                }`}
                                title={q.trangThai ? 'Ngừng hoạt động' : 'Kích hoạt'}
                              >
                                {q.trangThai ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenDelete(q)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Xóa câu hỏi"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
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

      {/* MODAL CHI TIẾT CÂU HỎI */}
      {detailQuestion && (
        <Modal
          isOpen={Boolean(detailQuestion)}
          onClose={() => setDetailQuestion(null)}
          title={`Chi Tiết Câu Hỏi: ${shortCode(detailQuestion.id)}`}
          size="md"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Thứ tự: <strong>#{detailQuestion.thuTu}</strong></span>
                <span className="text-slate-500">Loại: <strong>{getQuestionTypeMeta(detailQuestion.loaiCauHoi).label}</strong></span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bắt buộc: <strong>{detailQuestion.batBuoc ? 'Có' : 'Không'}</strong></span>
                <span className="text-slate-500">Ảnh minh chứng: <strong>{detailQuestion.batBuocMinhChung ? 'Bắt buộc' : 'Không'}</strong></span>
              </div>
            </div>

            <div>
              <span className="font-bold text-slate-700 block mb-1">Nội dung câu hỏi:</span>
              <p className="p-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium leading-relaxed">
                {detailQuestion.noiDung}
              </p>
            </div>

            {Array.isArray(detailQuestion.phuongAnTraLoi) && detailQuestion.phuongAnTraLoi.length > 0 && (
              <div>
                <span className="font-bold text-slate-700 block mb-1">Phương án trả lời:</span>
                <div className="flex flex-wrap gap-1.5">
                  {detailQuestion.phuongAnTraLoi.map((opt, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">
                      {opt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDetailQuestion(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL THÊM / CHỈNH SỬA CÂU HỎI KHẢO SÁT */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => { setIsFormModalOpen(false); setEditingQuestion(null); }}
        title={editingQuestion ? 'Sửa Câu Hỏi Khảo Sát' : 'Thêm Câu Hỏi Khảo Sát'}
        size="lg"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nội dung câu hỏi *
            </label>
            <textarea
              rows="3"
              required
              value={formData.noiDung}
              onChange={(e) => setFormData({ ...formData, noiDung: e.target.value })}
              placeholder="Nhập câu hỏi khảo sát..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Loại câu hỏi *</label>
              <select
                value={formData.loaiCauHoi}
                onChange={(e) => setFormData({ ...formData, loaiCauHoi: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
              >
                {QUESTION_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Thứ tự *</label>
              <input
                type="number"
                min="1"
                required
                value={formData.thuTu}
                onChange={(e) => setFormData({ ...formData, thuTu: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Trạng thái</label>
              <select
                value={formData.trangThai ? 'ACTIVE' : 'INACTIVE'}
                onChange={(e) => setFormData({ ...formData, trangThai: e.target.value === 'ACTIVE' })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
              >
                <option value="ACTIVE">Hoạt động</option>
                <option value="INACTIVE">Ngừng hoạt động</option>
              </select>
            </div>
          </div>

          {isChoiceQuestion && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800">Phương án trả lời *</h4>
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm</span>
                </button>
              </div>

              <div className="space-y-2">
                {formData.phuongAnTraLoi.map((opt, idx) => {
                  const isOptionUsed = (editingQuestion?.phuongAnDaSuDung || []).some(
                    u => u.toLowerCase() === String(opt || '').trim().toLowerCase()
                  );
                  return (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-center font-bold text-slate-400">#{idx + 1}</span>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`Phương án ${idx + 1}...`}
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(idx)}
                        disabled={isOptionUsed || formData.phuongAnTraLoi.length <= 2}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition"
                        title="Xóa phương án"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer hover:border-emerald-300 transition">
              <span className="font-bold text-slate-800">Bắt buộc trả lời</span>
              <input
                type="checkbox"
                checked={formData.batBuoc}
                onChange={(e) => setFormData({ ...formData, batBuoc: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer hover:border-emerald-300 transition">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-amber-600" />
                Bắt buộc ảnh minh chứng
              </span>
              <input
                type="checkbox"
                checked={formData.yeuCauMinhChung}
                onChange={(e) => handleToggleYeuCauMinhChung(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => { setIsFormModalOpen(false); setEditingQuestion(null); }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : (editingQuestion ? 'Lưu thay đổi' : 'Tạo câu hỏi')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, mode: null, question: null })}
        onConfirm={handleConfirmAction}
        title={
          confirmState.mode === 'DELETE'
            ? 'Xóa Câu Hỏi'
            : confirmState.question?.trangThai
              ? 'Ngừng Hoạt Động Câu Hỏi'
              : 'Kích Hoạt Câu Hỏi'
        }
        message={
          confirmState.mode === 'DELETE'
            ? `Xác nhận xóa câu hỏi "${confirmState.question?.noiDung}"?`
            : confirmState.question?.trangThai
              ? `Ngừng hoạt động câu hỏi "${confirmState.question?.noiDung}"?`
              : `Kích hoạt lại câu hỏi "${confirmState.question?.noiDung}"?`
        }
        confirmText={
          confirmState.mode === 'DELETE'
            ? 'Xóa'
            : confirmState.question?.trangThai
              ? 'Ngừng hoạt động'
              : 'Kích hoạt'
        }
      />
    </div>
  );
}
