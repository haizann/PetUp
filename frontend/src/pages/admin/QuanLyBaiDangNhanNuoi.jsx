import React, { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import apiClient from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { formatNhomTuoi } from '../../utils/hoTroThuCung';
import {
  Megaphone,
  Eye,
  EyeOff,
  Trash2,
  ShieldAlert,
  Edit2,
  Loader2,
  PawPrint,
  Upload,
  X,
  ZoomIn
} from 'lucide-react';
import {
  PageHeader,
  SearchFilterBar,
  StatusBadge,
  Modal,
  ConfirmModal,
  Pagination,
  EmptyState,
  formatDateTime
} from '../../components/admin/shared/AdminShared';
import LightboxXemAnh from '../../components/admin/shared/LightboxXemAnh';

export default function QuanLyBaiDangNhanNuoi() {
  const { adoptionPosts, pets, addAdoptionPost, updateAdoptionPost, deleteAdoptionPost, refreshData } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const [tuKhoa, setTuKhoa] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [trangThaiLoc, setTrangThaiLoc] = useState('ALL');
  const [loaiLoc, setLoaiLoc] = useState('ALL');
  const [speciesOptions, setSpeciesOptions] = useState([]);

  // Danh sách thú cưng có trạng thái DANG_CHO_DANG_BAI lấy trực tiếp từ Backend
  const [eligiblePets, setEligiblePets] = useState([]);
  const [loadingEligiblePets, setLoadingEligiblePets] = useState(false);

  // Thông tin thú cưng chỉ đọc khi mở form Sửa bài đăng
  const [editingPetInfo, setEditingPetInfo] = useState(null);

  useEffect(() => {
    const loadSpecies = async () => {
      try {
        const res = await apiClient.getDistinctPetSpecies();
        if (res.success) setSpeciesOptions(res.data || []);
      } catch (err) {
        console.error('Lỗi khi tải loài thú cưng:', err);
      }
    };
    loadSpecies();
  }, []);

  const fetchEligiblePetsFromBackend = useCallback(async () => {
    setLoadingEligiblePets(true);
    try {
      const res = await apiClient.getPetsByStatus('DANG_CHO_DANG_BAI');
      if (res.success && Array.isArray(res.data)) {
        setEligiblePets(res.data);
        return res.data;
      }
      setEligiblePets([]);
      return [];
    } catch (err) {
      console.error('Lỗi khi tải danh sách thú cưng chờ đăng bài:', err);
      setEligiblePets([]);
      return [];
    } finally {
      setLoadingEligiblePets(false);
    }
  }, []);

  const loadPosts = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      let statusParam = undefined;
      if (trangThaiLoc === 'true' || trangThaiLoc === 'DANG_HIEN_THI') {
        statusParam = true;
      } else if (trangThaiLoc === 'false' || trangThaiLoc === 'DA_AN') {
        statusParam = false;
      }

      const res = await apiClient.getFilterAdoptionPosts({
        keyword: tuKhoa.trim() || undefined,
        trangThai: statusParam,
        loai: loaiLoc !== 'ALL' ? loaiLoc : undefined,
        page: currentPage - 1,
        size: pageSize
      });
      if (res.success && res.data) {
        setPosts(res.data.content || []);
        setTotalElements(res.data.totalElements || 0);
        setTotalPages(res.data.totalPages || 1);
      } else if (!silent) {
        setPosts([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error('Lỗi khi tải bài đăng nhận nuôi:', err);
      if (!silent) {
        setPosts([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tuKhoa, trangThaiLoc, loaiLoc, currentPage, pageSize]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useRealtimeSync(['posts', 'pets', 'adoptions', 'handovers', 'medical'], () => {
    loadPosts({ silent: true });
  });

  const handleResetFilters = () => {
    setTuKhoa('');
    setTrangThaiLoc('ALL');
    setLoaiLoc('ALL');
    setCurrentPage(1);
  };

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [lightbox, setLightbox] = useState(null);

  const openLightbox = (images, index = 0, title = '') => {
    const valid = (images || []).filter(Boolean);
    if (valid.length === 0) return;
    setLightbox({
      images: valid,
      index: Math.max(0, Math.min(index, valid.length - 1)),
      title
    });
  };

  // Form State
  const [formData, setFormData] = useState({
    thuCungId: '',
    tieuDe: '',
    noiDung: '',
    hinhAnhs: [],
    trangThai: 'DANG_HIEN_THI'
  });

  const extractPostImages = useCallback((post) => {
    if (!post) return [];
    const list = Array.isArray(post.hinhAnhs)
      ? post.hinhAnhs.filter((url) => typeof url === 'string' && url.trim())
      : [];
    if (list.length > 0) return list;
    return post.hinhAnh && String(post.hinhAnh).trim() ? [String(post.hinhAnh).trim()] : [];
  }, []);

  const selectedEligiblePet = !editingPostId
    ? eligiblePets.find(p => String(p.id) === String(formData.thuCungId)) || null
    : null;

  const getPostPetStatus = useCallback((post) => {
    return (
      post?.trangThaiThuCung ||
      pets.find((p) => String(p.id) === String(post?.thuCungId))?.trangThai ||
      ''
    );
  }, [pets]);

  const canEditPost = useCallback((post) => {
    return getPostPetStatus(post) === 'DANG_CHO_NHAN_NUOI';
  }, [getPostPetStatus]);

  const isEditAllowed = !editingPostId || editingPetInfo?.trangThai === 'DANG_CHO_NHAN_NUOI';

  const buildEditingPetInfo = useCallback((post) => {
    const contextPet = pets.find(p => String(p.id) === String(post?.thuCungId));
    return {
      id: post?.thuCungId || contextPet?.id || '',
      tenThuCung: post?.tenThuCung || contextPet?.tenThuCung || 'Thú cưng',
      loai: post?.loaiThuCung || contextPet?.loai || '',
      gioiTinh: post?.gioiTinhThuCung || contextPet?.gioiTinh || '',
      nhomTuoi: post?.nhomTuoiThuCung || contextPet?.nhomTuoi || '',
      canNang: post?.canNangThuCung ?? contextPet?.canNang ?? null,
      trangThai: post?.trangThaiThuCung || contextPet?.trangThai || '',
      hinhAnh: post?.hinhAnh || post?.hinhAnhs?.[0] || post?.hinhAnhThuCung || contextPet?.hinhAnh || ''
    };
  }, [pets]);

  useEffect(() => {
    const baiDangId = location.state?.baiDangId || location.state?.postId;
    const thuCungId = location.state?.thuCungId || location.state?.petId;
    const post = adoptionPosts.find((item) => String(item.id) === String(baiDangId));
    if (!post) return;
    const targetPost = { ...post, thuCungId: post.thuCungId || thuCungId };
    if (!canEditPost(targetPost)) {
      showToast('Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }
    setEditingPostId(post.id);
    setEditingPetInfo(buildEditingPetInfo(targetPost));
    setFormData({
      thuCungId: '',
      tieuDe: post.tieuDe || '',
      noiDung: post.noiDung || '',
      hinhAnhs: extractPostImages(post),
      trangThai: (post.trangThai === false || post.trangThai === 'DA_AN') ? 'DA_AN' : 'DANG_HIEN_THI'
    });
    setIsAddModalOpen(true);
    window.history.replaceState({}, document.title, window.location.pathname);
  }, [location.state, adoptionPosts, buildEditingPetInfo, canEditPost, extractPostImages, showToast]);

  const handleOpenAdd = async () => {
    setEditingPostId(null);
    setEditingPetInfo(null);
    setFormData({
      thuCungId: '',
      tieuDe: '',
      noiDung: '',
      hinhAnhs: [],
      trangThai: 'DANG_HIEN_THI'
    });
    setIsAddModalOpen(true);
    await fetchEligiblePetsFromBackend();
  };

  const handleTogglePostVisibility = async (post) => {
    if (!post || !canEditPost(post)) {
      showToast('Chỉ có thể thay đổi trạng thái hiển thị khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
      return;
    }
    const nextVisible = !Boolean(post.trangThai);
    setSubmitting(true);
    try {
      const res = await updateAdoptionPost(post.id, { trangThai: nextVisible });
      if (res?.success !== false) {
        showToast(nextVisible ? 'Đã bật hiển thị bài đăng nhận nuôi!' : 'Đã ẩn bài đăng nhận nuôi!', 'success');
        if (selectedPost && String(selectedPost.id) === String(post.id)) {
          setSelectedPost((prev) => (prev ? { ...prev, trangThai: nextVisible } : prev));
        }
        await loadPosts({ silent: true });
        if (refreshData) await refreshData();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật trạng thái bài đăng'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = async (post) => {
    if (!canEditPost(post)) {
      showToast('Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
      return;
    }
    setEditingPostId(post.id);
    const initialPetInfo = buildEditingPetInfo(post);
    setEditingPetInfo(initialPetInfo);
    setFormData({
      thuCungId: '',
      tieuDe: post.tieuDe || '',
      noiDung: post.noiDung || '',
      hinhAnhs: extractPostImages(post),
      trangThai: (post.trangThai === false || post.trangThai === 'DA_AN') ? 'DA_AN' : 'DANG_HIEN_THI'
    });
    setIsAddModalOpen(true);

    if (post.thuCungId) {
      try {
        const petRes = await apiClient.getPet(post.thuCungId);
        if (petRes?.success && petRes.data) {
          const p = petRes.data;
          const freshPetInfo = {
            id: p.id,
            tenThuCung: p.tenThuCung || initialPetInfo.tenThuCung,
            loai: p.loai || initialPetInfo.loai,
            gioiTinh: p.gioiTinh || initialPetInfo.gioiTinh,
            nhomTuoi: p.nhomTuoi || initialPetInfo.nhomTuoi,
            canNang: p.canNang ?? initialPetInfo.canNang,
            trangThai: p.trangThai || initialPetInfo.trangThai,
            hinhAnh: p.hinhAnh || initialPetInfo.hinhAnh
          };
          setEditingPetInfo(freshPetInfo);
          if (freshPetInfo.trangThai && freshPetInfo.trangThai !== 'DANG_CHO_NHAN_NUOI') {
            showToast('Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
          }
        }
      } catch (err) {
        console.error('Không thể tải chi tiết thú cưng liên kết:', err);
      }
    }
  };

  const handleSelectPetChange = (thuCungId) => {
    if (!thuCungId) {
      setFormData(prev => ({
        ...prev,
        thuCungId: '',
        tieuDe: prev.tieuDe?.startsWith('Tìm gia đình yêu thương cho bé ') ? '' : prev.tieuDe
      }));
      return;
    }
    const pet = eligiblePets.find(p => String(p.id) === String(thuCungId));
    setFormData(prev => ({
      ...prev,
      thuCungId,
      tieuDe: pet?.tenThuCung ? `Tìm gia đình yêu thương cho bé ${pet.tenThuCung}` : prev.tieuDe,
      hinhAnhs: pet?.hinhAnh ? [pet.hinhAnh] : prev.hinhAnhs
    }));
  };

  const handleUploadPostImages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImages(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const res = await apiClient.uploadImage(file);
        if (res.success && (res.url || res.data)) {
          uploadedUrls.push(res.url || res.data);
        }
      }
      if (uploadedUrls.length > 0) {
        setFormData((prev) => ({
          ...prev,
          hinhAnhs: [...(prev.hinhAnhs || []), ...uploadedUrls]
        }));
        showToast(`Đã tải lên ${uploadedUrls.length} hình ảnh!`, 'success');
      } else {
        showToast('Không thể tải ảnh lên máy chủ', 'error');
      }
    } catch (err) {
      showToast('Lỗi tải ảnh: ' + err.message, 'error');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleRemovePostImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      hinhAnhs: (prev.hinhAnhs || []).filter((_, i) => i !== index)
    }));
  };

  const handleSetCoverPostImage = (index) => {
    if (index === 0) return;
    setFormData((prev) => {
      const list = prev.hinhAnhs || [];
      if (index >= list.length) return prev;
      return {
        ...prev,
        hinhAnhs: [list[index], ...list.filter((_, i) => i !== index)]
      };
    });
  };

  const handleCloseFormModal = () => {
    setIsAddModalOpen(false);
    setEditingPostId(null);
    setEditingPetInfo(null);
  };

  const handleSubmitAdd = async (e) => {
    e.preventDefault();

    if (!editingPostId) {
      if (eligiblePets.length === 0) {
        showToast('Hiện không có thú cưng đủ điều kiện tạo bài đăng nhận nuôi', 'warning');
        return;
      }
      if (!formData.thuCungId || !selectedEligiblePet) {
        showToast('Vui lòng chọn thú cưng đủ điều kiện trước khi đăng bài!', 'warning');
        return;
      }
    } else if (editingPetInfo?.trangThai !== 'DANG_CHO_NHAN_NUOI') {
      showToast('Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
      return;
    }

    if (!formData.tieuDe?.trim()) {
      showToast('Vui lòng nhập tiêu đề bài đăng!', 'warning');
      return;
    }
    if (!formData.noiDung?.trim()) {
      showToast('Vui lòng nhập nội dung bài đăng!', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const cleanedImages = (formData.hinhAnhs || []).filter((url) => typeof url === 'string' && url.trim());
      const res = editingPostId
        ? await updateAdoptionPost(editingPostId, {
          tieuDe: formData.tieuDe.trim(),
          noiDung: formData.noiDung.trim(),
          hinhAnhs: cleanedImages,
          trangThai: formData.trangThai
        })
        : await addAdoptionPost({
          thuCungId: selectedEligiblePet.id,
          tieuDe: formData.tieuDe.trim(),
          noiDung: formData.noiDung.trim(),
          hinhAnhs: cleanedImages.length > 0
            ? cleanedImages
            : (selectedEligiblePet.hinhAnh ? [selectedEligiblePet.hinhAnh] : []),
          trangThai: 'DANG_HIEN_THI',
          tenThuCung: selectedEligiblePet.tenThuCung || 'Thú cưng',
          tenNguoiDang: currentUser?.hoTen || 'Trần Cứu Hộ Đà Nẵng'
        });

      if (res?.success !== false) {
        handleCloseFormModal();
        await loadPosts();
        if (refreshData) refreshData();
        showToast(editingPostId ? 'Cập nhật bài đăng thành công!' : 'Đăng bài tìm mái ấm thành công!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể lưu bài đăng'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (selectedPost) {
      setSubmitting(true);
      try {
        const res = await deleteAdoptionPost(selectedPost.id);
        if (res?.success !== false) {
          setIsDeleteModalOpen(false);
          setSelectedPost(null);
          await loadPosts();
          if (refreshData) refreshData();
          showToast('Đã xóa bài đăng nhận nuôi!', 'success');
        } else {
          showToast('Lỗi: ' + (res?.message || 'Không thể xóa bài đăng'), 'error');
        }
      } catch (err) {
        showToast('Lỗi kết nối: ' + err.message, 'error');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bài Đăng Nhận Nuôi"
        icon={Megaphone}
        actionLabel="Tạo bài đăng"
        onAction={handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={tuKhoa}
        onSearchChange={(val) => {
          setTuKhoa(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Tìm theo tiêu đề, tên thú cưng..."
        onReset={handleResetFilters}
      >
        <select
          value={loaiLoc}
          onChange={(e) => { setLoaiLoc(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả loài</option>
          {speciesOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={trangThaiLoc}
          onChange={(e) => { setTrangThaiLoc(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="true">Đang hiển thị</option>
          <option value="false">Đã ẩn</option>
        </select>
      </SearchFilterBar>

      {posts.length === 0 ? (
        <EmptyState
          title="Không tìm thấy bài đăng"
          description="Chưa có bài đăng phù hợp với bộ lọc"
          actionLabel="Tạo bài đăng"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Thú cưng</th>
                  <th className="px-4 py-3.5">Tiêu đề</th>
                  <th className="px-4 py-3.5">Người đăng</th>
                  <th className="px-4 py-3.5">Ngày đăng</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="relative w-11 h-11 flex-shrink-0">
                          <img
                            src={extractPostImages(post)[0] || '/images/pet-placeholder.png'}
                            alt={post.tenThuCung}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200"
                          />
                          {extractPostImages(post).length > 1 && (
                            <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-slate-900/85 text-white text-[9px] font-bold">
                              +{extractPostImages(post).length - 1}
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">{post.tenThuCung}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{post.thuCungId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 max-w-[260px]">
                      <div className="font-bold text-slate-800 truncate" title={post.tieuDe}>
                        {post.tieuDe}
                      </div>
                      <div className="text-slate-500 truncate mt-0.5" title={post.noiDung}>
                        {post.noiDung}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 font-medium">
                      {post.tenNguoiDang || post.nguoiDang}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                      {formatDateTime(post.ngayDang)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        status={post.trangThai ? 'DANG_HIEN_THI' : 'DA_AN'}
                        label={post.trangThai ? 'Đang hiển thị' : 'Đã ẩn'}
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canEditPost(post) && !post.trangThai && (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleTogglePostVisibility(post)}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-semibold inline-flex items-center gap-1 transition disabled:opacity-50"
                            title="Hiển thị bài đăng lên trang nhận nuôi"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Hiển thị</span>
                          </button>
                        )}
                        <button
                          onClick={() => { setSelectedPost(post); setIsDetailModalOpen(true); }}
                          className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(post)}
                          disabled={!canEditPost(post)}
                          className={`p-2 rounded-lg transition ${
                            canEditPost(post)
                              ? 'text-slate-500 hover:text-blue-700 hover:bg-blue-50'
                              : 'text-slate-300 cursor-not-allowed'
                          }`}
                          title={
                            canEditPost(post)
                              ? 'Chỉnh sửa'
                              : 'Chỉ có thể sửa bài đăng khi thú cưng đang ở trạng thái Chờ nhận nuôi'
                          }
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedPost(post); setIsDeleteModalOpen(true); }}
                          className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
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

      {/* MODAL TẠO / CHỈNH SỬA BÀI ĐĂNG */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={handleCloseFormModal}
        title={editingPostId ? 'Sửa Bài Đăng Nhận Nuôi' : 'Tạo Bài Đăng Nhận Nuôi'}
        size="lg"
      >
        <form onSubmit={handleSubmitAdd} className="space-y-4 text-sm">
          {editingPostId ? (
            /* FORM SỬA BÀI ĐĂNG: Trường Thú cưng chỉ hiển thị để xem, không có dropdown/tìm kiếm/thay đổi */
            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Thú cưng đang liên kết</label>
                <div className="flex items-center gap-3.5 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={editingPetInfo?.hinhAnh || '/images/pet-placeholder.png'}
                    alt={editingPetInfo?.tenThuCung || 'Thú cưng'}
                    className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-slate-800 text-sm truncate">
                        {editingPetInfo?.tenThuCung || 'Thú cưng'}
                      </div>
                      {editingPetInfo?.trangThai && (
                        <StatusBadge status={editingPetInfo.trangThai} />
                      )}
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {editingPetInfo?.loai && <span>Loài: <strong>{editingPetInfo.loai}</strong></span>}
                      {editingPetInfo?.gioiTinh && <span>• Giới tính: <strong>{editingPetInfo.gioiTinh}</strong></span>}
                      {editingPetInfo?.nhomTuoi && <span>• Nhóm tuổi: <strong>{formatNhomTuoi(editingPetInfo.nhomTuoi)}</strong></span>}
                      {editingPetInfo?.canNang != null && <span>• Cân nặng: <strong>{editingPetInfo.canNang} kg</strong></span>}
                    </div>
                    {editingPetInfo?.id && (
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        Mã thú cưng: {editingPetInfo.id}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {!isEditAllowed && (
                <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span className="font-medium">
                    Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi.
                  </span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Trạng thái hiển thị</label>
                <select
                  value={formData.trangThai}
                  onChange={(e) => setFormData({ ...formData, trangThai: e.target.value })}
                  disabled={!isEditAllowed}
                  className={`w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none text-sm ${
                    !isEditAllowed ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''
                  }`}
                >
                  <option value="DANG_HIEN_THI">Đang hiển thị</option>
                  <option value="DA_AN">Đã ẩn</option>
                </select>
              </div>
            </div>
          ) : (
            /* FORM TẠO BÀI ĐĂNG: Dropdown chỉ chứa thú cưng trạng thái DANG_CHO_DANG_BAI từ Backend */
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Thú cưng *</label>
                {loadingEligiblePets ? (
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>Đang tải danh sách thú cưng chờ đăng bài từ hệ thống...</span>
                  </div>
                ) : eligiblePets.length === 0 ? (
                  <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span className="font-medium">Hiện không có thú cưng đủ điều kiện tạo bài đăng nhận nuôi</span>
                  </div>
                ) : (
                  <select
                    value={formData.thuCungId}
                    onChange={(e) => handleSelectPetChange(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none text-sm"
                    required
                  >
                    <option value="">-- Chọn thú cưng chờ đăng bài --</option>
                    {eligiblePets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.tenThuCung} ({p.loai}{p.gioiTinh ? ` - ${p.gioiTinh}` : ''})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Hiển thị thông tin nhận diện chi tiết khi đã chọn thú cưng để tránh chọn nhầm */}
              {selectedEligiblePet && (
                <div className="flex items-center gap-3.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50/50">
                  <img
                    src={selectedEligiblePet.hinhAnh || '/images/pet-placeholder.png'}
                    alt={selectedEligiblePet.tenThuCung}
                    className="w-14 h-14 rounded-lg object-cover border border-emerald-200 bg-white flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 text-sm truncate">
                        {selectedEligiblePet.tenThuCung}
                      </span>
                      <StatusBadge status={selectedEligiblePet.trangThai || 'DANG_CHO_DANG_BAI'} />
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>Loài: <strong>{selectedEligiblePet.loai}</strong></span>
                      {selectedEligiblePet.gioiTinh && <span>• Giới tính: <strong>{selectedEligiblePet.gioiTinh}</strong></span>}
                      {selectedEligiblePet.nhomTuoi && <span>• Nhóm tuổi: <strong>{formatNhomTuoi(selectedEligiblePet.nhomTuoi)}</strong></span>}
                      {selectedEligiblePet.canNang != null && <span>• Cân nặng: <strong>{selectedEligiblePet.canNang} kg</strong></span>}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">
                      Mã thú cưng: {selectedEligiblePet.id}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tiêu đề *</label>
            <input
              type="text"
              required
              value={formData.tieuDe}
              onChange={(e) => setFormData({ ...formData, tieuDe: e.target.value })}
              placeholder="Nhập tiêu đề bài đăng"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-slate-700">
                Hình ảnh {formData.hinhAnhs?.length > 0 && <span className="text-xs font-normal text-slate-500">({formData.hinhAnhs.length} ảnh)</span>}
              </label>
              {formData.hinhAnhs?.length > 1 && (
                <span className="text-[11px] text-slate-400">Bấm vào ảnh để đặt làm ảnh chính</span>
              )}
            </div>
            <label
              className={`flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-3 text-sm transition ${
                editingPostId && !isEditAllowed
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'border-slate-300 text-slate-600 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/30'
              }`}
            >
              {uploadingImages ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Đang tải ảnh lên...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">Chọn ảnh (có thể chọn nhiều ảnh)</span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadPostImages}
                disabled={uploadingImages || (Boolean(editingPostId) && !isEditAllowed)}
                className="hidden"
              />
            </label>

            {formData.hinhAnhs?.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 mt-3">
                {formData.hinhAnhs.map((image, index) => (
                  <div key={`${image}-${index}`} className="relative aspect-square">
                    <img
                      src={image}
                      alt={`Ảnh ${index + 1}`}
                      onClick={() => (!editingPostId || isEditAllowed) && handleSetCoverPostImage(index)}
                      title={index === 0 ? 'Ảnh chính' : 'Bấm để đặt làm ảnh chính'}
                      className={`w-full h-full rounded-lg object-cover border ${
                        index === 0
                          ? 'border-emerald-500 ring-1 ring-emerald-500'
                          : 'border-slate-200 cursor-pointer hover:opacity-90'
                      }`}
                    />
                    {index === 0 && (
                      <span className="absolute bottom-1 left-1 right-1 rounded bg-emerald-600/90 text-white text-[10px] font-semibold text-center py-0.5 pointer-events-none">
                        Ảnh chính
                      </span>
                    )}
                    {(!editingPostId || isEditAllowed) && (
                      <button
                        type="button"
                        onClick={() => handleRemovePostImage(index)}
                        className="absolute -top-1.5 -right-1.5 rounded-full bg-red-600 hover:bg-red-700 p-1 text-white shadow transition"
                        title="Xóa ảnh"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nội dung *</label>
            <textarea
              rows="4"
              required
              value={formData.noiDung}
              onChange={(e) => setFormData({ ...formData, noiDung: e.target.value })}
              placeholder="Nhập thông tin bài đăng"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleCloseFormModal}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImages || (editingPostId ? !isEditAllowed : (!formData.thuCungId || !selectedEligiblePet || eligiblePets.length === 0))}
              className={`px-5 py-2 rounded-lg text-white font-semibold transition ${
                !submitting && !uploadingImages && (editingPostId ? isEditAllowed : (formData.thuCungId && selectedEligiblePet && eligiblePets.length > 0))
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-xs'
                  : 'bg-slate-300 cursor-not-allowed text-slate-500'
              }`}
            >
              {submitting ? 'Đang lưu...' : (editingPostId ? 'Lưu thay đổi' : 'Đăng bài')}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL CHI TIẾT BÀI ĐĂNG */}
      {selectedPost && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title="Chi Tiết Bài Đăng"
          size="lg"
        >
          <div className="space-y-4 text-sm">
            {(() => {
              const detailImages = extractPostImages(selectedPost);
              const mainImage = detailImages[0] || '/images/pet-placeholder.png';
              const hasRealImages = detailImages.length > 0;
              return (
                <div className="space-y-2.5">
                  <div
                    className={`relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 ${hasRealImages ? 'cursor-zoom-in' : ''}`}
                    onClick={() => hasRealImages && openLightbox(detailImages, 0, selectedPost.tieuDe || selectedPost.tenThuCung)}
                  >
                    <img
                      src={mainImage}
                      alt={selectedPost.tenThuCung}
                      className="w-full h-64 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                    {hasRealImages && (
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 flex items-center justify-center transition-colors">
                        <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/65 text-white text-xs font-medium transition-opacity">
                          <ZoomIn className="w-3.5 h-3.5" />
                          Xem ảnh lớn
                        </span>
                      </div>
                    )}
                  </div>
                  {detailImages.length > 1 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {detailImages.map((imgUrl, idx) => (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => openLightbox(detailImages, idx, selectedPost.tieuDe || selectedPost.tenThuCung)}
                          className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 hover:border-emerald-500 transition cursor-zoom-in"
                          title={`Bấm để xem ảnh ${idx + 1}`}
                        >
                          <img
                            src={imgUrl}
                            alt={`${selectedPost.tenThuCung} - ảnh ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 flex items-center justify-center transition-colors">
                            <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={selectedPost.trangThai ? 'DANG_HIEN_THI' : 'DA_AN'}
                  label={selectedPost.trangThai ? 'Đang hiển thị' : 'Đã ẩn'}
                />
                {(() => {
                  const petStatus =
                    selectedPost.trangThaiThuCung ||
                    pets.find((p) => String(p.id) === String(selectedPost.thuCungId))?.trangThai;
                  return petStatus ? <StatusBadge status={petStatus} /> : null;
                })()}
              </div>
              <span className="text-xs text-slate-400">Ngày đăng: {formatDateTime(selectedPost.ngayDang) || selectedPost.ngayDang}</span>
            </div>
            <h3 className="text-lg font-bold text-slate-800">{selectedPost.tieuDe}</h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{selectedPost.noiDung}</p>
            <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500">
              Người đăng: <strong className="text-slate-700">{selectedPost.tenNguoiDang || selectedPost.nguoiDang}</strong> • Thú cưng: <strong className="text-slate-700">{selectedPost.tenThuCung}</strong> ({selectedPost.thuCungId})
            </div>
            <div className="flex justify-end gap-2 pt-2">
              {canEditPost(selectedPost) && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleTogglePostVisibility(selectedPost)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold text-xs transition disabled:opacity-50 ${
                    selectedPost.trangThai
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  }`}
                >
                  {selectedPost.trangThai ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{selectedPost.trangThai ? 'Ẩn bài đăng' : 'Hiển thị bài đăng'}</span>
                </button>
              )}
              <button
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
        title="Xóa Bài Đăng"
        message={`Xác nhận xóa bài đăng "${selectedPost?.tieuDe}"?`}
        confirmText="Xóa"
      />

      <LightboxXemAnh
        lightbox={lightbox}
        onChange={(index) => setLightbox((prev) => (prev ? { ...prev, index } : null))}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
