import React, { useState, useEffect, useCallback } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import { useToast } from '../../contexts/ThongBaoContext';
import ImageUpload from '../../components/common/ImageUpload';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { formatNhomTuoi, NHOM_TUOI_OPTIONS } from '../../utils/hoTroThuCung';
import {
  PawPrint,
  Edit2,
  Trash2,
  Megaphone,
  Eye,
  EyeOff,
  Upload,
  X,
  MapPin,
  ClipboardList,
  Stethoscope,
  Syringe,
  RefreshCw,
  User,
  Phone,
  Mail,
  HeartHandshake,
  AlertTriangle,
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
  LoadingSpinner,
  formatDateTime
} from '../../components/admin/shared/AdminShared';
import LightboxXemAnh from '../../components/admin/shared/LightboxXemAnh';

const shortPetCode = (id) => {
  if (!id) return 'TC---';
  const raw = String(id).replace(/-/g, '').toUpperCase();
  const head = raw.slice(0, 6);
  const tail = raw.slice(-6);
  return `TC-${/^([0-9A-F])\1{3,}/.test(head) ? tail : head}`;
};

const formatVaccineDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  const iso = String(value).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return iso.split('-').reverse().join('/');
  }
  return iso;
};

const isVaccineForSpecies = (vaccine, petLoai) => {
  const target = String(vaccine?.doiTuong || 'CA_HAI').toUpperCase();
  if (target === 'CA_HAI' || !petLoai) return true;
  const norm = String(petLoai)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase();
  if (norm.includes('CHO') || norm === 'DOG') return target === 'CHO';
  if (norm.includes('MEO') || norm === 'CAT') return target === 'MEO';
  return true;
};

const getLatestVaccinationDate = (vaccine, history = []) => {
  if (!vaccine || !Array.isArray(history) || history.length === 0) return '';
  const matched = history.filter((item) => {
    if (item.vacXinId && vaccine.id && String(item.vacXinId) === String(vaccine.id)) {
      return true;
    }
    return item.tenVacXin && vaccine.tenVacXin &&
      String(item.tenVacXin).trim().toLowerCase() === String(vaccine.tenVacXin).trim().toLowerCase();
  });
  if (matched.length === 0) return '';
  matched.sort((a, b) => new Date(b.ngayTiem || 0).getTime() - new Date(a.ngayTiem || 0).getTime());
  return formatVaccineDate(matched[0].ngayTiem);
};

export default function QuanLyThuCung() {
  const { adoptionPosts, addPet, updatePet, deletePet, addHealthRecord, addAdoptionPost, updateAdoptionPost, refreshData } = useAdminData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const isVet = currentUser?.vaiTro === 'BAC_SI_THU_Y';

  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [tuKhoa, setTuKhoa] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loai, setLoai] = useState('ALL');
  const [trangThai, setTrangThai] = useState('ALL');
  const [nhomTuoi, setNhomTuoi] = useState('ALL');

  // Dynamic Options from Backend
  const [speciesOptions, setSpeciesOptions] = useState([]);
  const [nhomTuoiOptions, setNhomTuoiOptions] = useState([]);
  const [trangThaiOptions, setTrangThaiOptions] = useState([]);

  useEffect(() => {
    const loadDynamicOptions = async () => {
      try {
        const [speciesRes, nhomTuoiRes, trangThaiRes] = await Promise.all([
          apiClient.getDistinctPetSpecies(),
          apiClient.getTuyChon('nhom-tuoi'),
          apiClient.getTuyChon('trang-thai-thu-cung')
        ]);
        if (speciesRes.success) setSpeciesOptions(speciesRes.data || []);
        if (nhomTuoiRes.success) setNhomTuoiOptions(nhomTuoiRes.data || []);
        if (trangThaiRes.success) setTrangThaiOptions(trangThaiRes.data || []);
      } catch (err) {
        console.error('Lỗi khi tải tùy chọn thú cưng:', err);
      }
    };
    loadDynamicOptions();
  }, []);

  const loadPets = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiClient.getFilterPets({
        keyword: tuKhoa.trim() || undefined,
        loai: loai !== 'ALL' ? loai : undefined,
        nhomTuoi: nhomTuoi !== 'ALL' ? nhomTuoi : undefined,
        trangThai: trangThai !== 'ALL' ? trangThai : undefined,
        page: currentPage - 1,
        size: pageSize,
        sortBy: 'ngayTao',
        sortDirection: 'DESC'
      });
      if (res.success && res.data) {
        setPets(res.data.content || []);
        setTotalElements(res.data.totalElements || 0);
        setTotalPages(res.data.totalPages || 1);
      } else if (!silent) {
        setPets([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách thú cưng:', err);
      if (!silent) {
        setPets([]);
        setTotalElements(0);
        setTotalPages(1);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tuKhoa, loai, nhomTuoi, trangThai, currentPage, pageSize]);

  useEffect(() => {
    loadPets();
  }, [loadPets]);

  useRealtimeSync(['pets', 'posts', 'adoptions', 'handovers', 'medical', 'reports'], () => {
    loadPets({ silent: true });
  });

  const handleResetFilters = () => {
    setTuKhoa('');
    setLoai('ALL');
    setTrangThai('ALL');
    setNhomTuoi('ALL');
    setCurrentPage(1);
  };

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [isMedicalModalOpen, setIsMedicalModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState([]);
  const [vaccinationHistory, setVaccinationHistory] = useState([]);
  const [vaccines, setVaccines] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [medicalForm, setMedicalForm] = useState({
    canNang: '',
    tinhTrangSucKhoe: '',
    benhLy: '',
    ketLuan: 'CAN_DIEU_TRI',
    duDieuKienNhanNuoi: false,
    ghiChu: '',
    vacXinIds: [],
    hinhAnhs: []
  });
  const [uploadingMedicalImages, setUploadingMedicalImages] = useState(false);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [isPostDetailModalOpen, setIsPostDetailModalOpen] = useState(false);
  const [selectedAdoptionPost, setSelectedAdoptionPost] = useState(null);
  const [editingAdoptionPostId, setEditingAdoptionPostId] = useState(null);
  const [selectedPet, setSelectedPet] = useState(null);
  const canRequestReExam = Boolean(!isVet && selectedPet && ['DANG_CHO_DANG_BAI', 'DANG_CHO_NHAN_NUOI'].includes(selectedPet.trangThai));
  const [postForm, setPostForm] = useState({ tieuDe: '', noiDung: '' });
  const [uploadingPostImages, setUploadingPostImages] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    tenThuCung: '',
    loai: 'Chó',
    gioiTinh: 'Đực',
    nhomTuoi: 'TRUONG_THANH',
    canNang: '',
    hinhAnh: '',
    diaChiCuuHo: '',
    nguonTiepNhan: 'TRUNG_TAM_CUU_TRO',
    daKiemTraSucKhoe: false,
    bacSiXacNhan: '',
    moTa: ''
  });

  const handleOpenAdd = () => {
    setFormData({
      tenThuCung: '',
      loai: 'Chó',
      gioiTinh: 'Đực',
      nhomTuoi: 'TRUONG_THANH',
      canNang: '',
      hinhAnh: '',
      diaChiCuuHo: '',
      nguonTiepNhan: 'TRUNG_TAM_CUU_TRO',
      daKiemTraSucKhoe: false,
      bacSiXacNhan: '',
      moTa: ''
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (pet) => {
    setSelectedPet(pet);
    setFormData({
      ...pet,
      nguonTiepNhan: 'TRUNG_TAM_CUU_TRO',
      diaChiCuuHo: pet.diaChiCuuHo || pet.diaChiTiepNhan || ''
    });
    setIsEditModalOpen(true);
  };

  const handleOpenDetail = async (pet) => {
    setSelectedPet(pet);
    setVaccinationHistory(Array.isArray(pet.danhSachTiemChung) ? pet.danhSachTiemChung : []);
    const existingPost = adoptionPosts.find((item) => String(item.thuCungId) === String(pet.id)) || null;
    setSelectedAdoptionPost(existingPost);
    setIsDetailModalOpen(true);
    try {
      const requests = [
        apiClient.getPet(pet.id),
        apiClient.getMedicalRecordsByPet(pet.id),
        apiClient.getVaccinationRecordsByPet(pet.id)
      ];
      if (!existingPost) {
        requests.push(apiClient.getBaiDang());
      }
      const [petDetailRes, medicalRes, vaccinationRes, postsRes] = await Promise.all(requests);
      if (petDetailRes?.success && petDetailRes.data) {
        setSelectedPet((prev) => ({ ...(prev || pet), ...petDetailRes.data }));
      }
      if (medicalRes?.success) {
        setMedicalHistory(medicalRes.data || []);
      } else {
        setMedicalHistory([]);
      }
      if (vaccinationRes?.success && Array.isArray(vaccinationRes.data)) {
        setVaccinationHistory(vaccinationRes.data);
      } else if (Array.isArray(petDetailRes?.data?.danhSachTiemChung)) {
        setVaccinationHistory(petDetailRes.data.danhSachTiemChung);
      } else {
        setVaccinationHistory(Array.isArray(pet.danhSachTiemChung) ? pet.danhSachTiemChung : []);
      }
      if (!existingPost && postsRes?.success && Array.isArray(postsRes.data)) {
        const matched = postsRes.data.find((b) => String(b.thuCungId) === String(pet.id));
        if (matched) {
          setSelectedAdoptionPost({
            id: matched.id,
            thuCungId: matched.thuCungId,
            tenThuCung: matched.tenThuCung || pet.tenThuCung,
            loaiThuCung: matched.loaiThuCung || pet.loai,
            tieuDe: matched.tieuDe,
            noiDung: matched.noiDung,
            hinhAnh: matched.hinhAnhs?.[0] || matched.hinhAnh || pet.hinhAnh || '',
            hinhAnhs: matched.hinhAnhs || (matched.hinhAnh ? [matched.hinhAnh] : []),
            ngayDang: matched.ngayDang || '',
            tenNguoiDang: matched.tenNguoiDang || 'Đội Cứu Hộ PetUp',
            trangThai: (matched.trangThai === false || matched.trangThai === 'DA_AN') ? 'DA_AN' : 'DANG_HIEN_THI'
          });
        }
      }
    } catch (err) {
      console.error('Lỗi khi tải thông tin chi tiết thú cưng:', err);
      setMedicalHistory([]);
      setVaccinationHistory([]);
    }
  };

  const linkedAdoptionPost = selectedPet
    ? (selectedAdoptionPost && String(selectedAdoptionPost.thuCungId) === String(selectedPet.id)
        ? selectedAdoptionPost
        : adoptionPosts.find((item) => String(item.thuCungId) === String(selectedPet.id)) || null)
    : null;

  const handleViewAdoptionPostFromDetail = () => {
    if (!linkedAdoptionPost) return;
    setSelectedAdoptionPost(linkedAdoptionPost);
    setIsPostDetailModalOpen(true);
  };

  const handleRequestReExam = async () => {
    if (!selectedPet) return;
    if (!['DANG_CHO_DANG_BAI', 'DANG_CHO_NHAN_NUOI'].includes(selectedPet.trangThai)) {
      showToast('Chỉ có thể yêu cầu khám lại cho thú cưng đang Chờ đăng bài hoặc Chờ nhận nuôi!', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await updatePet(selectedPet.id, {
        ...selectedPet,
        trangThai: 'CHO_KHAM_LAI'
      });
      if (res?.success !== false) {
        showToast(
          linkedAdoptionPost
            ? `Đã chuyển thú cưng "${selectedPet.tenThuCung}" sang Chờ khám lại và tạm ẩn bài đăng nhận nuôi!`
            : `Đã chuyển thú cưng "${selectedPet.tenThuCung}" sang trạng thái Chờ khám lại!`,
          'success'
        );
        setSelectedPet((prev) => ({ ...prev, trangThai: 'CHO_KHAM_LAI' }));
        setSelectedAdoptionPost((prev) => (prev ? { ...prev, trangThai: 'DA_AN' } : prev));
        await loadPets();
        if (refreshData) await refreshData();
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể yêu cầu khám lại'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePostVisibilityFromDetail = async () => {
    if (!selectedAdoptionPost || !canEditSelectedAdoptionPost) return;
    const isCurrentlyVisible = !(selectedAdoptionPost.trangThai === false || selectedAdoptionPost.trangThai === 'DA_AN');
    const nextVisible = !isCurrentlyVisible;
    setSubmitting(true);
    try {
      const res = await updateAdoptionPost(selectedAdoptionPost.id, {
        trangThai: nextVisible
      });
      if (res?.success !== false) {
        setSelectedAdoptionPost((prev) => (prev ? { ...prev, trangThai: nextVisible ? 'DANG_HIEN_THI' : 'DA_AN' } : prev));
        showToast(nextVisible ? 'Đã hiển thị bài đăng nhận nuôi!' : 'Đã ẩn bài đăng nhận nuôi!', 'success');
        await loadPets();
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

  const handleOpenDelete = (pet) => {
    setSelectedPet(pet);
    setIsDeleteModalOpen(true);
  };

  const handleOpenPost = (pet) => {
    setEditingAdoptionPostId(null);
    setSelectedPet(pet);
    setPostForm({
      tieuDe: pet?.tenThuCung ? `Tìm gia đình yêu thương cho bé ${pet.tenThuCung}` : '',
      noiDung: '',
      hinhAnhs: pet.hinhAnh ? [pet.hinhAnh] : []
    });
    setIsPostModalOpen(true);
  };

  const canEditSelectedAdoptionPost =
    (selectedPet?.trangThai || selectedAdoptionPost?.trangThaiThuCung) === 'DANG_CHO_NHAN_NUOI';

  const handleOpenPostEdit = () => {
    if (!canEditSelectedAdoptionPost) {
      showToast('Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
      return;
    }
    setPostForm({
      tieuDe: selectedAdoptionPost.tieuDe || '',
      noiDung: selectedAdoptionPost.noiDung || '',
      hinhAnhs: selectedAdoptionPost.hinhAnhs?.length
        ? selectedAdoptionPost.hinhAnhs
        : (selectedAdoptionPost.hinhAnh ? [selectedAdoptionPost.hinhAnh] : [])
    });
    setEditingAdoptionPostId(selectedAdoptionPost.id);
    setIsPostDetailModalOpen(false);
    setIsPostModalOpen(true);
  };

  const handlePostImages = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    setUploadingPostImages(true);
    try {
      const uploaded = await Promise.all(files.map(async (file) => {
        if (!file.type.startsWith('image/')) return null;
        const result = await apiClient.uploadImage(file);
        return result.success && result.url ? result.url : null;
      }));
      const validImages = uploaded.filter(Boolean);
      setPostForm((current) => ({
        ...current,
        hinhAnhs: [...(current.hinhAnhs || []), ...validImages]
      }));
      if (validImages.length < files.length) {
        showToast('Một số ảnh chưa tải lên được nên chưa được thêm vào bài đăng.', 'error');
      }
    } finally {
      setUploadingPostImages(false);
      event.target.value = '';
    }
  };

  const handleSubmitPost = async (event) => {
    event.preventDefault();
    if (editingAdoptionPostId && (selectedPet?.trangThai || selectedAdoptionPost?.trangThaiThuCung) !== 'DANG_CHO_NHAN_NUOI') {
      showToast('Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi!', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = editingAdoptionPostId
        ? await updateAdoptionPost(editingAdoptionPostId, {
          ...postForm,
          trangThai: 'DANG_HIEN_THI'
        })
        : await addAdoptionPost({
          thuCungId: selectedPet.id,
          ...postForm,
          trangThai: 'DANG_HIEN_THI'
        });
      if (res?.success !== false) {
        setIsPostModalOpen(false);
        setEditingAdoptionPostId(null);
        await loadPets();
        if (refreshData) refreshData();
        showToast(editingAdoptionPostId ? 'Cập nhật bài đăng thành công!' : 'Tạo bài đăng nhận nuôi thành công!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể tạo bài đăng'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const extractMedicalImages = useCallback((record) => {
    if (!record) return [];
    if (Array.isArray(record.hinhAnhs) && record.hinhAnhs.length > 0) {
      return record.hinhAnhs.filter((url) => typeof url === 'string' && url.trim());
    }
    const raw = record.duongDanAnh || record.hinhAnh || '';
    if (!raw || typeof raw !== 'string') return [];
    return raw.split(',').map((u) => u.trim()).filter(Boolean);
  }, []);

  const handleUploadMedicalImages = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    setUploadingMedicalImages(true);
    try {
      const uploaded = await Promise.all(files.map(async (file) => {
        if (!file.type.startsWith('image/')) return null;
        const result = await apiClient.uploadImage(file);
        return result.success && (result.url || result.data) ? (result.url || result.data) : null;
      }));
      const validImages = uploaded.filter(Boolean);
      if (validImages.length > 0) {
        setMedicalForm((curr) => ({
          ...curr,
          hinhAnhs: [...(curr.hinhAnhs || []), ...validImages]
        }));
      }
      if (validImages.length < files.length) {
        showToast('Một số ảnh chưa tải lên được.', 'error');
      }
    } finally {
      setUploadingMedicalImages(false);
      event.target.value = '';
    }
  };

  const handleOpenMedicalRecord = async (pet) => {
    setSelectedPet(pet);
    setVaccines([]);
    setVaccinationHistory(Array.isArray(pet.danhSachTiemChung) ? pet.danhSachTiemChung : []);
    setMedicalForm({
      canNang: pet.canNang || '',
      tinhTrangSucKhoe: '',
      benhLy: '',
      ketLuan: 'CAN_DIEU_TRI',
      duDieuKienNhanNuoi: false,
      ghiChu: '',
      vacXinIds: [],
      hinhAnhs: []
    });
    setIsMedicalModalOpen(true);

    const [vaccineRes, vaccinationRes, petDetailRes] = await Promise.all([
      apiClient.getVaccines(pet.loai),
      apiClient.getVaccinationRecordsByPet(pet.id),
      apiClient.getPet(pet.id)
    ]);
    if (vaccineRes.success) {
      setVaccines((vaccineRes.data || []).filter((v) => isVaccineForSpecies(v, pet.loai)));
    } else {
      showToast('Không thể tải danh sách vaccine: ' + vaccineRes.message, 'error');
    }
    if (vaccinationRes.success && Array.isArray(vaccinationRes.data)) {
      setVaccinationHistory(vaccinationRes.data);
    } else if (Array.isArray(petDetailRes?.data?.danhSachTiemChung)) {
      setVaccinationHistory(petDetailRes.data.danhSachTiemChung);
    }
  };

  const handleOpenMedicalHistory = async (pet) => {
    setSelectedPet(pet);
    setMedicalHistory([]);
    setVaccinationHistory(Array.isArray(pet.danhSachTiemChung) ? pet.danhSachTiemChung : []);
    setLoadingHistory(true);
    setIsHistoryModalOpen(true);
    try {
      const [res, vaccinationRes, petDetailRes] = await Promise.all([
        apiClient.getMedicalRecordsByPet(pet.id),
        apiClient.getVaccinationRecordsByPet(pet.id),
        apiClient.getPet(pet.id)
      ]);
      if (res.success) {
        setMedicalHistory(res.data || []);
      } else {
        showToast('Không thể tải lịch sử hồ sơ y tế: ' + res.message, 'error');
      }
      if (vaccinationRes.success && Array.isArray(vaccinationRes.data)) {
        setVaccinationHistory(vaccinationRes.data);
      } else if (Array.isArray(petDetailRes?.data?.danhSachTiemChung)) {
        setVaccinationHistory(petDetailRes.data.danhSachTiemChung);
      } else {
        setVaccinationHistory(Array.isArray(pet.danhSachTiemChung) ? pet.danhSachTiemChung : []);
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmitMedicalRecord = async (e) => {
    e.preventDefault();
    const isDeceased = medicalForm.ketLuan === 'DA_MAT';
    if (isDeceased && !medicalForm.ghiChu.trim() && !medicalForm.benhLy.trim()) {
      showToast('Khi kết luận Đã mất, vui lòng ghi rõ nguyên nhân trong phần Ghi chú hoặc Bệnh lý.', 'warning');
      return;
    }
    const cleanedImages = (medicalForm.hinhAnhs || []).filter((url) => typeof url === 'string' && url.trim());
    if (cleanedImages.length === 0) {
      showToast('Vui lòng tải lên ít nhất 1 hình ảnh khám sức khỏe!', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const recordPayload = {
        thuCungId: selectedPet.id,
        canNang: Number(medicalForm.canNang),
        tinhTrangSucKhoe: medicalForm.tinhTrangSucKhoe,
        benhLy: medicalForm.benhLy,
        ketLuan: medicalForm.ketLuan,
        duDieuKienNhanNuoi: medicalForm.ketLuan === 'DU_DIEU_KIEN',
        duongDanAnh: cleanedImages.join(','),
        hinhAnhs: cleanedImages,
        ghiChu: medicalForm.ghiChu
      };
      const res = addHealthRecord
        ? await addHealthRecord(recordPayload)
        : await apiClient.createMedicalRecord(recordPayload);

      if (res?.success !== false) {
        if (!isDeceased && medicalForm.vacXinIds.length > 0) {
          const vaccinationResults = await Promise.all(
            medicalForm.vacXinIds.map((vacXinId) => apiClient.createVaccinationRecord({
              thuCungId: selectedPet.id,
              vacXinId,
              ghiChu: medicalForm.ghiChu
            }))
          );
          const failedVaccination = vaccinationResults.find((vaccinationRes) => !vaccinationRes.success);
          if (failedVaccination) {
            showToast('Đã tạo hồ sơ y tế nhưng chưa ghi nhận đủ các mũi tiêm: ' + failedVaccination.message, 'error');
            return;
          }
        }
        setIsMedicalModalOpen(false);
        const isEligibleNow = medicalForm.ketLuan === 'DU_DIEU_KIEN';
        setSelectedAdoptionPost((prev) => (prev ? { ...prev, trangThai: isEligibleNow ? 'DANG_HIEN_THI' : 'DA_AN' } : prev));
        await loadPets();
        if (refreshData) await refreshData();
        showToast(
          isDeceased
            ? 'Đã tạo hồ sơ y tế và cập nhật trạng thái thú cưng sang Đã mất.'
            : medicalForm.vacXinIds.length > 0
              ? 'Tạo hồ sơ y tế và ghi nhận mũi tiêm thành công!'
              : 'Tạo hồ sơ y tế thành công!',
          'success'
        );
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể tạo hồ sơ y tế'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getDateKey = (value) => {
    if (!value) return '';
    const text = String(value);
    if (text.includes('T')) return text.split('T')[0];
    if (text.includes(' ')) return text.split(' ')[0];
    return text.slice(0, 10);
  };

  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await addPet(formData);
      if (res?.success !== false) {
        setIsAddModalOpen(false);
        await loadPets();
        if (refreshData) refreshData();
        showToast('Tiếp nhận thú cưng mới thành công!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể tiếp nhận thú cưng'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await updatePet(selectedPet.id, formData);
      if (res?.success !== false) {
        setIsEditModalOpen(false);
        await loadPets();
        if (refreshData) refreshData();
        showToast('Cập nhật thông tin thú cưng thành công!', 'success');
      } else {
        showToast('Lỗi: ' + (res?.message || 'Không thể cập nhật'), 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (selectedPet) {
      setSubmitting(true);
      try {
        const res = await deletePet(selectedPet.id);
        if (res?.success !== false) {
          setIsDeleteModalOpen(false);
          setSelectedPet(null);
          await loadPets();
          if (refreshData) refreshData();
          showToast('Đã xóa thú cưng khỏi hệ thống!', 'success');
        } else {
          showToast('Lỗi: ' + (res?.message || 'Không thể xóa'), 'error');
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
        title="Quản Lý Thú Cưng"
        icon={PawPrint}
        actionLabel={isVet ? undefined : 'Tiếp nhận thú cưng'}
        onAction={isVet ? undefined : handleOpenAdd}
      />

      <SearchFilterBar
        searchValue={tuKhoa}
        onSearchChange={(val) => {
          setTuKhoa(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Tìm theo tên, giống loài hoặc nơi tiếp nhận..."
        onReset={handleResetFilters}
      >
        <select
          value={loai}
          onChange={(e) => { setLoai(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả loài</option>
          {speciesOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={nhomTuoi}
          onChange={(e) => { setNhomTuoi(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả nhóm tuổi</option>
          {nhomTuoiOptions.map((o) => (
            <option key={o.code} value={o.code}>{o.label}</option>
          ))}
        </select>

        <select
          value={trangThai}
          onChange={(e) => { setTrangThai(e.target.value); setCurrentPage(1); }}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="ALL">Tất cả trạng thái</option>
          {(isVet
            ? trangThaiOptions.filter((o) => ['CHO_KHAM', 'CHO_KHAM_LAI', 'DANG_DIEU_TRI'].includes(o.code))
            : trangThaiOptions
          ).map((o) => (
            <option key={o.code} value={o.code}>{o.label}</option>
          ))}
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingSpinner text="Đang tải danh sách thú cưng..." />
      ) : pets.length === 0 ? (
        <EmptyState
          title="Không tìm thấy thú cưng"
          description="Thử tìm kiếm với từ khóa khác hoặc thêm thú cưng mới"
          actionLabel={isVet ? undefined : 'Tiếp nhận thú cưng'}
          onAction={isVet ? undefined : handleOpenAdd}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Mã TC</th>
                  <th className="px-4 py-3.5">Thú cưng</th>
                  <th className="px-4 py-3.5">Loài / Giới tính</th>
                  <th className="px-4 py-3.5">Nhóm tuổi / Cân nặng</th>
                  <th className="px-4 py-3.5">Nơi tiếp nhận</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {pets.map((pet) => {
                  const petPost = adoptionPosts.find((item) => String(item.thuCungId) === String(pet.id)) || null;
                  const hasPost = Boolean(petPost);
                  const isPostHidden = hasPost && (petPost.trangThai === false || petPost.trangThai === 'DA_AN');
                  const isReadyWithHiddenPost = pet.trangThai === 'DANG_CHO_NHAN_NUOI' && isPostHidden;
                  const isPriority = pet.trangThai === 'DANG_CHO_DANG_BAI';
                  return (
                    <tr
                      key={pet.id}
                      className={`transition ${
                        isPriority
                          ? 'bg-amber-50/55 hover:bg-amber-50/85 font-semibold text-slate-900'
                          : isReadyWithHiddenPost
                            ? 'bg-orange-50/40 hover:bg-orange-50/75'
                            : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td
                        className={`px-4 py-3.5 whitespace-nowrap font-mono ${
                          isPriority
                            ? 'font-extrabold text-slate-950 shadow-[inset_3px_0_0_0_#f59e0b]'
                            : isReadyWithHiddenPost
                              ? 'font-bold text-slate-900 shadow-[inset_3px_0_0_0_#f97316]'
                              : 'font-bold text-slate-700'
                        }`}
                        title={pet.id}
                      >
                        {shortPetCode(pet.id)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {pet.hinhAnh ? (
                            <img
                              src={pet.hinhAnh}
                              alt={pet.tenThuCung}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-100 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center flex-shrink-0">
                              <PawPrint className="w-4 h-4" />
                            </div>
                          )}
                          <div className="max-w-[160px]">
                            <div
                              className={`truncate ${isPriority ? 'font-extrabold text-slate-950' : 'font-bold text-slate-800'}`}
                              title={pet.tenThuCung}
                            >
                              {pet.tenThuCung}
                            </div>
                            <div className={`text-[11px] truncate ${isPriority ? 'font-semibold text-slate-600' : 'text-slate-400'}`}>
                              {pet.ngayTiepNhan || 'Trung tâm cứu trợ'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className={`px-4 py-3.5 whitespace-nowrap ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                        {pet.loai} <span className={isPriority ? 'text-slate-400' : 'text-slate-300'}>•</span> {pet.gioiTinh}
                      </td>
                      <td className={`px-4 py-3.5 whitespace-nowrap ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                        {formatNhomTuoi(pet.nhomTuoi)} <span className={isPriority ? 'text-slate-400' : 'text-slate-300'}>•</span> {pet.canNang} kg
                      </td>
                      <td className={`px-4 py-3.5 max-w-[200px] ${isPriority ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                        <div className="flex items-center gap-1.5 truncate" title={pet.diaChiCuuHo || pet.diaChiTiepNhan}>
                          <MapPin className={`w-3.5 h-3.5 flex-shrink-0 ${isPriority ? 'text-amber-600' : 'text-slate-400'}`} />
                          <span className="truncate">{pet.diaChiCuuHo || pet.diaChiTiepNhan || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={pet.trangThai} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(pet)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isVet ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenMedicalHistory(pet)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                title="Lịch sử y tế"
                              >
                                <ClipboardList className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenMedicalRecord(pet)}
                                disabled={pet.trangThai === 'DA_MAT'}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                                title={pet.trangThai === 'DA_MAT' ? 'Thú cưng đã mất — không thể tạo thêm hồ sơ y tế' : 'Tạo hồ sơ y tế'}
                              >
                                <Stethoscope className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              {(pet.daKiemTraSucKhoe || pet.trangThai === 'DANG_CHO_DANG_BAI' || hasPost) && (
                                isReadyWithHiddenPost ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedPet(pet);
                                      setSelectedAdoptionPost(petPost);
                                      setIsPostDetailModalOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-300 transition"
                                    title="Bài đăng đang ẩn — Bấm để xem hoặc bật hiển thị"
                                  >
                                    <EyeOff className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (petPost) {
                                        setSelectedPet(pet);
                                        setSelectedAdoptionPost(petPost);
                                        setIsPostDetailModalOpen(true);
                                      } else {
                                        handleOpenPost(pet);
                                      }
                                    }}
                                    className={`p-1.5 rounded-lg transition ${
                                      hasPost
                                        ? isPostHidden
                                          ? 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                                          : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                                        : pet.trangThai === 'DANG_CHO_DANG_BAI'
                                          ? 'text-sky-600 hover:text-sky-700 hover:bg-sky-50'
                                          : 'text-slate-500 hover:text-emerald-700 hover:bg-emerald-50'
                                    }`}
                                    title={
                                      hasPost
                                        ? (isPostHidden ? 'Xem bài đăng (Đã ẩn)' : 'Xem bài đăng (Đang hiển thị)')
                                        : 'Đăng bài nhận nuôi'
                                    }
                                  >
                                    {hasPost && isPostHidden ? (
                                      <EyeOff className="w-4 h-4" />
                                    ) : (
                                      <Megaphone className="w-4 h-4" />
                                    )}
                                  </button>
                                )
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(pet)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                title="Chỉnh sửa"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDelete(pet)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="Xóa"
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

      <Modal
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
        title={`${editingAdoptionPostId ? 'Sửa bài đăng' : 'Tạo bài đăng'}: ${selectedPet?.tenThuCung || ''}`}
        size="lg"
      >
        <form onSubmit={handleSubmitPost} className="space-y-4 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center gap-3">
            <img
              src={selectedPet?.hinhAnh || '/images/pet-placeholder.png'}
              alt={selectedPet?.tenThuCung || 'Thú cưng'}
              className="h-12 w-12 rounded-lg object-cover bg-white border border-slate-200"
            />
            <div>
              <p className="font-bold text-slate-800">{selectedPet?.tenThuCung}</p>
              <p className="text-xs text-slate-500">
                {[selectedPet?.loai, selectedPet?.gioiTinh, selectedPet?.giongLoai].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tiêu đề *</label>
            <input
              required
              value={postForm.tieuDe}
              onChange={(e) => setPostForm({ ...postForm, tieuDe: e.target.value })}
              placeholder="Nhập tiêu đề bài đăng"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nội dung *</label>
            <textarea
              required
              rows="4"
              value={postForm.noiDung}
              onChange={(e) => setPostForm({ ...postForm, noiDung: e.target.value })}
              placeholder="Nhập thông tin bài đăng"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none resize-y"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Hình ảnh</label>
            <label className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 py-3 text-xs font-medium text-slate-600 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition">
              <Upload className="w-4 h-4" />
              {uploadingPostImages ? 'Đang tải ảnh...' : 'Chọn ảnh'}
              <input type="file" accept="image/*" multiple onChange={handlePostImages} className="hidden" disabled={uploadingPostImages} />
            </label>
            {postForm.hinhAnhs?.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3">
                {postForm.hinhAnhs.map((image, index) => (
                  <div key={`${image}-${index}`} className="relative aspect-square rounded-lg overflow-visible">
                    <img
                      src={image}
                      alt={`Ảnh ${index + 1}`}
                      onClick={() => {
                        if (index === 0) return;
                        setPostForm((curr) => ({
                          ...curr,
                          hinhAnhs: [curr.hinhAnhs[index], ...curr.hinhAnhs.filter((_, i) => i !== index)]
                        }));
                      }}
                      title={index === 0 ? 'Ảnh đại diện' : 'Bấm để đặt làm ảnh đại diện'}
                      className={`w-full h-full rounded-lg object-cover border ${index === 0 ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200 cursor-pointer hover:opacity-90'}`}
                    />
                    {index === 0 && (
                      <span className="absolute bottom-1 left-1 right-1 rounded bg-emerald-600/90 text-white text-[10px] font-semibold text-center py-0.5 pointer-events-none">
                        Ảnh chính
                      </span>
                    )}
                    <button type="button" onClick={() => setPostForm({ ...postForm, hinhAnhs: postForm.hinhAnhs.filter((_, imageIndex) => imageIndex !== index) })} className="absolute -top-1.5 -right-1.5 rounded-full bg-red-600 p-1 text-white shadow">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsPostModalOpen(false)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition">
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs shadow-xs transition disabled:opacity-50">
              <Megaphone className="w-3.5 h-3.5" />
              {submitting ? 'Đang lưu...' : (editingAdoptionPostId ? 'Lưu thay đổi' : 'Đăng bài')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isPostDetailModalOpen}
        onClose={() => setIsPostDetailModalOpen(false)}
        title={`Bài đăng: ${selectedAdoptionPost?.tenThuCung || selectedPet?.tenThuCung || ''}`}
        size="lg"
      >
        {selectedAdoptionPost && (
          <div className="space-y-4">
            {(() => {
              const postImages = selectedAdoptionPost.hinhAnhs?.length > 0
                ? selectedAdoptionPost.hinhAnhs.filter(Boolean)
                : (selectedAdoptionPost.hinhAnh ? [selectedAdoptionPost.hinhAnh] : []);
              if (postImages.length === 0) return null;
              const postTitle = selectedAdoptionPost.tieuDe || selectedAdoptionPost.tenThuCung || selectedPet?.tenThuCung || 'Ảnh bài đăng';
              return (
                <div className="grid grid-cols-3 gap-2">
                  {postImages.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setLightbox({ images: postImages, index, title: postTitle })}
                      className="relative group w-full aspect-square rounded-lg overflow-hidden border border-slate-200 hover:border-emerald-500 transition cursor-zoom-in"
                      title="Bấm để xem ảnh lớn"
                    >
                      <img
                        src={image}
                        alt={`${selectedAdoptionPost.tenThuCung || 'Thú cưng'} - ảnh ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 flex items-center justify-center transition-colors">
                        <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </button>
                  ))}
                </div>
              );
            })()}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-slate-800">{selectedAdoptionPost.tieuDe}</h3>
                <StatusBadge
                  status={(selectedAdoptionPost.trangThai === false || selectedAdoptionPost.trangThai === 'DA_AN') ? 'DA_AN' : 'DANG_HIEN_THI'}
                />
              </div>
              <p className="mt-2 text-sm text-slate-600 whitespace-pre-line">{selectedAdoptionPost.noiDung}</p>
              <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>Ngày đăng: <strong>{formatDateTime(selectedAdoptionPost.ngayDang) || selectedAdoptionPost.ngayDang || '—'}</strong></span>
                {selectedAdoptionPost.tenNguoiDang && (
                  <span>Người đăng: <strong>{selectedAdoptionPost.tenNguoiDang}</strong></span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsPostDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition"
              >
                Đóng
              </button>
              {!isVet && canEditSelectedAdoptionPost && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleTogglePostVisibilityFromDetail}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold text-xs transition disabled:opacity-50 ${
                    (selectedAdoptionPost.trangThai === false || selectedAdoptionPost.trangThai === 'DA_AN')
                      ? 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {(selectedAdoptionPost.trangThai === false || selectedAdoptionPost.trangThai === 'DA_AN')
                    ? 'Hiển thị bài đăng'
                    : 'Ẩn bài đăng'}
                </button>
              )}
              {!isVet && (
                <button
                  type="button"
                  onClick={handleOpenPostEdit}
                  disabled={!canEditSelectedAdoptionPost}
                  title={
                    canEditSelectedAdoptionPost
                      ? 'Sửa bài đăng'
                      : 'Chỉ có thể sửa bài đăng khi thú cưng đang ở trạng thái Chờ nhận nuôi'
                  }
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-lg font-semibold text-xs transition ${
                    canEditSelectedAdoptionPost
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Edit2 className="w-3.5 h-3.5" /> Sửa bài đăng
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL THÊM MỚI / SỬA THÚ CƯNG */}
      <Modal
        isOpen={isAddModalOpen || isEditModalOpen}
        onClose={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}
        title={isAddModalOpen ? 'Tiếp Nhận Thú Cưng' : 'Cập Nhật Thú Cưng'}
        size="lg"
      >
        <form onSubmit={isAddModalOpen ? handleSubmitAdd : handleSubmitEdit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tên thú cưng *</label>
              <input
                type="text"
                required
                value={formData.tenThuCung}
                onChange={(e) => setFormData({ ...formData, tenThuCung: e.target.value })}
                placeholder="Nhập tên thú cưng"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Loài *</label>
              <select
                value={formData.loai}
                onChange={(e) => setFormData({ ...formData, loai: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="Chó">Chó</option>
                <option value="Mèo">Mèo</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nguồn tiếp nhận</label>
              <input
                type="text"
                value="Trung tâm cứu trợ"
                readOnly
                disabled
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 font-medium cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giới tính</label>
              <select
                value={formData.gioiTinh}
                onChange={(e) => setFormData({ ...formData, gioiTinh: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="Đực">Đực</option>
                <option value="Cái">Cái</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nhóm tuổi</label>
              <select
                value={formData.nhomTuoi}
                onChange={(e) => setFormData({ ...formData, nhomTuoi: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                {nhomTuoiOptions.length > 0 ? (
                  nhomTuoiOptions.map(o => (
                    <option key={o.code} value={o.code}>{o.label}</option>
                  ))
                ) : (
                  NHOM_TUOI_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cân nặng (kg)</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={formData.canNang ?? ''}
                onChange={(e) => setFormData({ ...formData, canNang: e.target.value })}
                placeholder="Nhập cân nặng (kg)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nơi tiếp nhận</label>
            <input
              type="text"
              value={formData.diaChiCuuHo || ''}
              onChange={(e) => setFormData({ ...formData, diaChiCuuHo: e.target.value })}
              placeholder="Nhập nơi tiếp nhận"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <ImageUpload
            label="Hình ảnh"
            value={formData.hinhAnh}
            onChange={(val) => setFormData({ ...formData, hinhAnh: val })}
          />

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mô tả</label>
            <textarea
              rows="3"
              value={formData.moTa}
              onChange={(e) => setFormData({ ...formData, moTa: e.target.value })}
              placeholder="Nhập mô tả tình trạng sức khỏe, tính cách"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg text-white font-semibold text-xs shadow-xs transition"
            >
              {submitting ? 'Đang lưu...' : (isAddModalOpen ? 'Lưu tiếp nhận' : 'Cập nhật')}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL CHI TIẾT THÚ CƯNG */}
      {selectedPet && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Chi Tiết Thú Cưng: ${selectedPet.tenThuCung}`}
          size="lg"
        >
          <div className="space-y-4 text-sm">
            <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <img
                src={selectedPet.hinhAnh || '/images/pet-placeholder.png'}
                alt={selectedPet.tenThuCung}
                className="w-24 h-24 rounded-lg object-cover border border-slate-200 bg-white flex-shrink-0"
              />
              <div className="space-y-1.5 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-800">{selectedPet.tenThuCung}</h3>
                    <span
                      className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600"
                      title={selectedPet.id}
                    >
                      {shortPetCode(selectedPet.id)}
                    </span>
                  </div>
                  <StatusBadge status={selectedPet.trangThai} />
                </div>
                <p className="text-slate-600 font-medium text-xs">
                  {selectedPet.loai} • {selectedPet.gioiTinh} • {formatNhomTuoi(selectedPet.nhomTuoi)}
                </p>
                <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Cân nặng: <strong>{selectedPet.canNang} kg</strong></span>
                  <span>Nguồn tiếp nhận: <strong>Trung tâm cứu trợ</strong></span>
                  <span>Tiếp nhận: <strong>{selectedPet.ngayTiepNhan || '—'}</strong></span>
                </div>
                <div className="text-xs text-slate-500 pt-0.5">
                  <MapPin className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                  {selectedPet.diaChiCuuHo || selectedPet.diaChiTiepNhan || '—'}
                </div>
              </div>
            </div>

            {/* THÔNG TIN NGƯỜI NHẬN NUÔI (HIỂN THỊ KHI BÉ ĐÃ ĐƯỢC NHẬN NUÔI HOẶC ĐÃ MẤT SAU KHI NHẬN NUÔI) */}
            {(selectedPet.tenNguoiNhanNuoi || selectedPet.trangThai === 'DA_DUOC_NHAN_NUOI') && (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <h4 className="font-bold text-emerald-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-emerald-600" />
                  <span>Thông tin người nhận nuôi</span>
                </h4>
                {selectedPet.tenNguoiNhanNuoi ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>Họ và tên: <strong>{selectedPet.tenNguoiNhanNuoi}</strong></span>
                    </div>
                    {selectedPet.sdtNguoiNhanNuoi && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span>SĐT: <strong>{selectedPet.sdtNguoiNhanNuoi}</strong></span>
                      </div>
                    )}
                    {selectedPet.emailNguoiNhanNuoi && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span>Email: <strong>{selectedPet.emailNguoiNhanNuoi}</strong></span>
                      </div>
                    )}
                    {selectedPet.ngayBanGiao && (
                      <div>
                        <span>Ngày bàn giao: <strong>{formatDateTime(selectedPet.ngayBanGiao)}</strong></span>
                      </div>
                    )}
                    {selectedPet.diaChiNguoiNhanNuoi && (
                      <div className="sm:col-span-2 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>Địa chỉ: <strong>{selectedPet.diaChiNguoiNhanNuoi}</strong></span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Đang cập nhật thông tin người nhận nuôi.</p>
                )}
              </div>
            )}

            {/* THÔNG TIN XÁC NHẬN THÚ CƯNG ĐÃ MẤT (LÝ DO, NGÀY MẤT, NGƯỜI XÁC NHẬN) */}
            {selectedPet.trangThai === 'DA_MAT' && (
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/60 space-y-2">
                <h4 className="font-bold text-rose-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Thông tin xác nhận bé đã mất</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-700">
                  <div>
                    <span className="text-slate-500">Ngày bé mất: </span>
                    <strong className="text-rose-800">
                      {selectedPet.ngayMat
                        ? String(selectedPet.ngayMat).slice(0, 10).split('-').reverse().join('/')
                        : 'Chưa cập nhật'}
                    </strong>
                  </div>
                  {selectedPet.nguonXacNhanMat && (
                    <div>
                      <span className="text-slate-500">Nguồn ghi nhận: </span>
                      <strong>{selectedPet.nguonXacNhanMat}</strong>
                    </div>
                  )}
                  {selectedPet.tenNguoiXacNhanMat && (
                    <div>
                      <span className="text-slate-500">Người xác nhận: </span>
                      <strong>{selectedPet.tenNguoiXacNhanMat}</strong>
                    </div>
                  )}
                  {selectedPet.ngayXacNhanMat && (
                    <div>
                      <span className="text-slate-500">Thời gian xác nhận: </span>
                      <strong>{formatDateTime(selectedPet.ngayXacNhanMat)}</strong>
                    </div>
                  )}
                </div>
                <div className="pt-1.5 border-t border-rose-200/70 text-xs">
                  <span className="font-semibold text-rose-900 block mb-0.5">Lý do bé mất:</span>
                  <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                    {selectedPet.lyDoMat || 'Chưa ghi nhận lý do cụ thể.'}
                  </p>
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Mô tả</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{selectedPet.moTa || 'Chưa có mô tả'}</p>
            </div>

            <details className="group rounded-xl border border-slate-200 bg-white overflow-hidden" open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 font-bold text-slate-800 text-xs">
                <span className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-emerald-600" />
                  Lịch sử khám ({medicalHistory.length})
                </span>
                <span className="text-xs text-slate-400 transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <div className="border-t border-slate-100 bg-slate-50/50 p-3.5 space-y-2.5">
                {medicalHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có lịch sử khám.</p>
                ) : (
                  medicalHistory.map((record) => {
                    const recordImages = extractMedicalImages(record);
                    return (
                      <div key={record.id} className="rounded-lg bg-white border border-slate-200 p-3 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-slate-800">
                            {formatDateTime(record.ngayKiemTra) || '—'}
                          </strong>
                          <StatusBadge status={record.ketLuan || record.trangThai} />
                        </div>
                        <p><span className="font-semibold">Tình trạng:</span> {record.tinhTrangSucKhoe || '—'}</p>
                        <p><span className="font-semibold">Bệnh lý:</span> {record.benhLy || 'Không có'}</p>
                        {record.ghiChu && <p><span className="font-semibold">Ghi chú:</span> {record.ghiChu}</p>}
                        {recordImages.length > 0 && (
                          <div className="pt-1.5">
                            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                              {recordImages.map((imgUrl, idx) => (
                                <button
                                  key={`${record.id}-img-${idx}`}
                                  type="button"
                                  onClick={() => setLightbox({
                                    images: recordImages,
                                    index: idx,
                                    title: `Hồ sơ y tế ${selectedPet?.tenThuCung || ''} · ${formatDateTime(record.ngayKiemTra) || ''}`
                                  })}
                                  className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 hover:border-emerald-500 transition cursor-zoom-in"
                                  title="Bấm để xem chi tiết ảnh"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`Ảnh khám ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                                    <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </details>

            <details className="group rounded-xl border border-slate-200 bg-white overflow-hidden" open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 font-bold text-slate-800 text-xs">
                <span className="flex items-center gap-2">
                  <Syringe className="w-4 h-4 text-sky-600" />
                  Lịch sử tiêm vaccine ({vaccinationHistory.length})
                </span>
                <span className="text-xs text-slate-400 transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <div className="border-t border-slate-100 bg-slate-50/50 p-3.5 space-y-2.5">
                {vaccinationHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có lịch sử tiêm vaccine.</p>
                ) : (
                  vaccinationHistory.map((record) => (
                    <div key={record.id} className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-slate-800">{record.tenVacXin || 'Vaccine'}</strong>
                        <span className="text-slate-500">{formatDateTime(record.ngayTiem) || '—'}</span>
                      </div>
                      {record.ghiChu && <p className="mt-1 text-slate-600">{record.ghiChu}</p>}
                    </div>
                  ))
                )}
              </div>
            </details>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                {canRequestReExam && (
                  <button
                    type="button"
                    onClick={handleRequestReExam}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-semibold shadow-xs transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${submitting ? 'animate-spin' : ''}`} />
                    Yêu cầu khám lại
                  </button>
                )}
              </div>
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

      {/* MODAL TẠO HỒ SƠ Y TẾ & LỊCH SỬ DÀNH CHO BÁC SĨ THÚ Y */}
      {isVet && (
        <>
          <Modal
            isOpen={isMedicalModalOpen}
            onClose={() => setIsMedicalModalOpen(false)}
            title={`Tạo hồ sơ y tế: ${selectedPet?.tenThuCung || ''}`}
            size="lg"
          >
            <form onSubmit={handleSubmitMedicalRecord} className="space-y-4 text-sm">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-slate-200 flex-shrink-0">
                  {selectedPet?.hinhAnh ? (
                    <img src={selectedPet.hinhAnh} alt={selectedPet.tenThuCung} className="w-full h-full object-cover" />
                  ) : (
                    <PawPrint className="w-6 h-6 m-3 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-800 truncate">{selectedPet?.tenThuCung}</h4>
                  <p className="text-xs text-slate-500">{selectedPet?.loai} · {selectedPet?.gioiTinh} · {shortPetCode(selectedPet?.id)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cân nặng (kg) *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    required
                    value={medicalForm.canNang}
                    onChange={(e) => setMedicalForm({ ...medicalForm, canNang: e.target.value })}
                    placeholder="Nhập cân nặng (kg)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kết luận *</label>
                  <select
                    value={medicalForm.ketLuan}
                    onChange={(e) => {
                      const nextKetLuan = e.target.value;
                      setMedicalForm({
                        ...medicalForm,
                        ketLuan: nextKetLuan,
                        duDieuKienNhanNuoi: nextKetLuan === 'DU_DIEU_KIEN',
                        vacXinIds: nextKetLuan === 'DA_MAT' ? [] : medicalForm.vacXinIds
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="CAN_DIEU_TRI">Cần điều trị</option>
                    <option value="DU_DIEU_KIEN">Đủ điều kiện nhận nuôi</option>
                    <option value="DA_MAT">Đã mất</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tình trạng sức khỏe *</label>
                  <textarea
                    required
                    rows="2"
                    value={medicalForm.tinhTrangSucKhoe}
                    onChange={(e) => setMedicalForm({ ...medicalForm, tinhTrangSucKhoe: e.target.value })}
                    placeholder={medicalForm.ketLuan === 'DA_MAT' ? 'Nhập tình trạng lúc xác nhận' : 'Nhập kết quả kiểm tra lâm sàng'}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none resize-y"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {medicalForm.ketLuan === 'DA_MAT' ? 'Nguyên nhân / Bệnh lý' : 'Bệnh lý'}
                  </label>
                  <textarea
                    rows="2"
                    value={medicalForm.benhLy}
                    onChange={(e) => setMedicalForm({ ...medicalForm, benhLy: e.target.value })}
                    placeholder={medicalForm.ketLuan === 'DA_MAT' ? 'Nhập nguyên nhân hoặc bệnh lý' : 'Nhập bệnh lý nếu có'}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none resize-y"
                  />
                </div>
              </div>

              {medicalForm.ketLuan !== 'DA_MAT' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <label className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <Syringe className="w-4 h-4 text-sky-600" />
                    Vaccine tiêm phòng ({selectedPet?.loai || 'Thú cưng'})
                  </label>
                  {vaccines.length === 0 ? (
                    <p className="text-xs text-slate-500">Chưa có danh sách vaccine phù hợp.</p>
                  ) : (
                    <div className="space-y-2">
                      {vaccines.map((vaccine) => {
                        const checked = medicalForm.vacXinIds.includes(vaccine.id);
                        const injectedDate = getLatestVaccinationDate(vaccine, vaccinationHistory);
                        return (
                          <label
                            key={vaccine.id}
                            className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 cursor-pointer transition ${
                              checked
                                ? 'border-slate-900 bg-white text-slate-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => setMedicalForm({
                                  ...medicalForm,
                                  vacXinIds: e.target.checked
                                    ? [...medicalForm.vacXinIds, vaccine.id]
                                    : medicalForm.vacXinIds.filter((id) => id !== vaccine.id)
                                })}
                                className="accent-zinc-900 flex-shrink-0"
                              />
                              <span className="text-xs font-medium truncate" title={vaccine.tenVacXin}>
                                {vaccine.tenVacXin}
                              </span>
                            </div>
                            {injectedDate && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium whitespace-nowrap flex-shrink-0">
                                Đã tiêm ngày {injectedDate}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">
                    Hình ảnh khám sức khỏe * {medicalForm.hinhAnhs?.length > 0 && <span className="text-xs font-normal text-slate-500">({medicalForm.hinhAnhs.length} ảnh)</span>}
                  </label>
                </div>
                <label className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 py-3 text-xs font-medium text-slate-600 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/30 transition">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>{uploadingMedicalImages ? 'Đang tải ảnh lên...' : 'Chọn hình ảnh khám (có thể chọn nhiều ảnh)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadMedicalImages}
                    disabled={uploadingMedicalImages}
                    className="hidden"
                  />
                </label>
                {medicalForm.hinhAnhs?.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-2.5">
                    {medicalForm.hinhAnhs.map((imgUrl, idx) => (
                      <div key={`${imgUrl}-${idx}`} className="relative aspect-square">
                        <button
                          type="button"
                          onClick={() => setLightbox({
                            images: medicalForm.hinhAnhs,
                            index: idx,
                            title: `Ảnh khám sức khỏe ${selectedPet?.tenThuCung || ''}`
                          })}
                          className="group w-full h-full rounded-lg overflow-hidden border border-slate-200 hover:border-emerald-500 transition cursor-zoom-in block"
                          title="Bấm để xem ảnh lớn"
                        >
                          <img src={imgUrl} alt={`Ảnh khám ${idx + 1}`} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 flex items-center justify-center transition-colors">
                            <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMedicalForm((curr) => ({
                            ...curr,
                            hinhAnhs: (curr.hinhAnhs || []).filter((_, i) => i !== idx)
                          }))}
                          className="absolute -top-1.5 -right-1.5 rounded-full bg-red-600 hover:bg-red-700 p-1 text-white shadow transition"
                          title="Xóa ảnh"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {medicalForm.ketLuan === 'DA_MAT' ? 'Ghi chú / Nguyên nhân xác nhận *' : 'Ghi chú'}
                </label>
                <textarea
                  rows="2"
                  required={medicalForm.ketLuan === 'DA_MAT' && !medicalForm.benhLy.trim()}
                  value={medicalForm.ghiChu}
                  onChange={(e) => setMedicalForm({ ...medicalForm, ghiChu: e.target.value })}
                  placeholder={medicalForm.ketLuan === 'DA_MAT' ? 'Nhập nguyên nhân và thời điểm xác nhận' : 'Nhập thuốc dùng, lịch tái khám'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none resize-y"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsMedicalModalOpen(false)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium text-xs transition">
                  Hủy
                </button>
                <button type="submit" disabled={submitting || uploadingMedicalImages} className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs shadow-xs transition disabled:opacity-50">
                  <Stethoscope className="w-3.5 h-3.5" />
                  {submitting ? 'Đang lưu...' : 'Lưu hồ sơ'}
                </button>
              </div>
            </form>
          </Modal>

          <Modal
            isOpen={isHistoryModalOpen}
            onClose={() => setIsHistoryModalOpen(false)}
            title={`Lịch sử y tế: ${selectedPet?.tenThuCung || ''}`}
            size="lg"
          >
            {loadingHistory ? (
              <LoadingSpinner text="Đang tải hồ sơ y tế..." />
            ) : medicalHistory.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">Chưa có hồ sơ y tế.</div>
            ) : (
              <div className="space-y-3">
                {medicalHistory.map((record) => {
                  const checkDate = getDateKey(record.ngayKiemTra);
                  const vaccinationsOnDate = vaccinationHistory.filter((vaccination) =>
                    getDateKey(vaccination.ngayTiem) === checkDate
                  );
                  const recordImages = extractMedicalImages(record);
                  return (
                    <div key={record.id} className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <strong className="text-slate-800">
                          Ngày khám: {formatDateTime(record.ngayKiemTra) || '—'}
                        </strong>
                        <StatusBadge status={record.ketLuan || record.trangThai} />
                      </div>
                      <p><span className="font-semibold">Tình trạng:</span> {record.tinhTrangSucKhoe || record.chuanDoan || '—'}</p>
                      <p><span className="font-semibold">Bệnh lý:</span> {record.benhLy || 'Không có'}</p>
                      <p><span className="font-semibold">Cân nặng:</span> {record.canNang ? `${record.canNang} kg` : '—'}</p>
                      {record.ghiChu && <p><span className="font-semibold">Ghi chú:</span> {record.ghiChu}</p>}
                      {recordImages.length > 0 && (
                        <div className="pt-1">
                          <p className="text-xs font-semibold text-slate-700 mb-1.5">
                            Hình ảnh khám ({recordImages.length} ảnh):
                          </p>
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {recordImages.map((imgUrl, idx) => (
                              <button
                                key={`${record.id}-hist-img-${idx}`}
                                type="button"
                                onClick={() => setLightbox({
                                  images: recordImages,
                                  index: idx,
                                  title: `Lịch sử y tế ${selectedPet?.tenThuCung || ''} · ${formatDateTime(record.ngayKiemTra) || ''}`
                                })}
                                className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 hover:border-emerald-500 transition cursor-zoom-in"
                                title="Bấm để xem chi tiết ảnh"
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Ảnh khám ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                                  <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {vaccinationsOnDate.length > 0 && (
                        <div className="mt-2 rounded-lg border border-sky-100 bg-sky-50/60 p-2.5 text-xs">
                          <p className="flex items-center gap-1.5 font-semibold text-sky-800">
                            <Syringe className="w-3.5 h-3.5" /> Mũi tiêm
                          </p>
                          {vaccinationsOnDate.map((vaccination) => (
                            <p key={vaccination.id} className="mt-1 text-slate-600">
                              {vaccination.tenVacXin || 'Vaccine'} · {formatDateTime(vaccination.ngayTiem) || '—'}
                              {vaccination.ghiChu ? ` · ${vaccination.ghiChu}` : ''}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Modal>
        </>
      )}

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xóa Thú Cưng"
        message={`Xác nhận xóa thú cưng "${selectedPet?.tenThuCung}"?`}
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
