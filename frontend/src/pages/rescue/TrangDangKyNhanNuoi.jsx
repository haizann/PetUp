import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  Heart,
  HeartHandshake,
  Loader2,
  MapPin,
  PawPrint,
  Phone,
  Scale,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import { useAuth } from '../../contexts/XacThucContext';
import { formatNhomTuoi } from '../../utils/hoTroThuCung';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=85';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

const ADOPTION_STEPS = [
  {
    step: '01',
    title: 'Xét duyệt hồ sơ',
    desc: 'Trung tâm xem xét thông tin khảo sát trong 1–2 ngày làm việc.'
  },
  {
    step: '02',
    title: 'Hẹn gặp trực tiếp',
    desc: 'Bạn đến trung tâm làm quen và tương tác cùng bé.'
  },
  {
    step: '03',
    title: 'Ký cam kết & bàn giao',
    desc: 'Hoàn tất thủ tục nhận nuôi và đón bé về mái ấm mới.'
  },
  {
    step: '04',
    title: 'Cập nhật định kỳ',
    desc: 'Gửi báo cáo tình trạng sức khỏe của bé sau 30, 60 và 90 ngày.'
  }
];

const APPLICATION_STATUS_LABELS = {
  CHO_DUYET: 'Chờ duyệt',
  DA_DUYET: 'Đã duyệt',
  TU_CHOI: 'Từ chối',
  DA_BAN_GIAO: 'Đã bàn giao',
  DA_HUY: 'Đã hủy'
};

export default function TrangDangKyNhanNuoi({ pets = [], posts = [], currentUser, showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [pet, setPet] = useState(() => pets.find(item => String(item.id) === String(id)) || null);
  const [post, setPost] = useState(() => posts.find(item => String(item.thuCungId) === String(id) && item.trangThai !== false) || null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  // proofImages[questionId] = { previewUrl, serverUrl, fileName, uploading, error }
  const [proofImages, setProofImages] = useState({});
  const [previewLightbox, setPreviewLightbox] = useState(null);
  const [applicantInfo, setApplicantInfo] = useState({
    hoTen: currentUser?.hoTen || '',
    soDienThoai: currentUser?.soDienThoai || '',
    diaChi: currentUser?.diaChi || ''
  });
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [existingApplication, setExistingApplication] = useState(null);

  useEffect(() => {
    setApplicantInfo({
      hoTen: currentUser?.hoTen || '',
      soDienThoai: currentUser?.soDienThoai || '',
      diaChi: currentUser?.diaChi || ''
    });
  }, [currentUser?.id]);

  const loadRegistrationData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    const [petRes, postRes, questionRes, applicationsRes] = await Promise.all([
      apiClient.getPet(id),
      apiClient.getBaiDang(),
      apiClient.getActiveSurveyQuestions(),
      currentUser ? apiClient.getMyAdoptions() : Promise.resolve({ success: true, data: [] })
    ]);
    if (petRes.success) setPet(petRes.data);
    else if (!silent) setError(petRes.message || 'Không thể tải thông tin thú cưng.');
    if (postRes.success) {
      const matched = postRes.data.find(item => String(item.thuCungId) === String(id) && item.trangThai !== false);
      if (matched) {
        setPost(matched);
        setError('');
      } else {
        setPost(null);
        setError('Bài đăng nhận nuôi không còn công khai hoặc không tồn tại.');
      }
    }
    if (questionRes.success) {
      const sorted = [...(questionRes.data || [])].sort((a, b) => (a.thuTu || 0) - (b.thuTu || 0));
      setQuestions(sorted);
    } else if (!silent) {
      setError(previous => previous || questionRes.message || 'Không thể tải câu hỏi khảo sát.');
    }
    if (applicationsRes.success) {
      // Hồ sơ DA_HUY vẫn được phép tiếp tục đăng ký lại; chỉ chặn hồ sơ bị TU_CHOI hoặc đang hoạt động
      setExistingApplication(
        (applicationsRes.data || []).find(
          item => String(item.thuCungId) === String(id) && item.trangThai !== 'DA_HUY'
        ) || null
      );
    }
    if (!silent) {
      setLoading(false);
      setLoadingQuestions(false);
    }
  }, [id, currentUser?.id]);

  useEffect(() => {
    loadRegistrationData({ silent: false });
  }, [loadRegistrationData]);

  useRealtimeSync(['pets', 'posts', 'surveys', 'adoptions', 'handovers'], () => {
    loadRegistrationData({ silent: true });
  });

  const requiredQuestions = useMemo(() => questions.filter(question => question.batBuoc), [questions]);
  const requiredImageQuestions = useMemo(() => questions.filter(question => question.batBuocMinhChung), [questions]);
  const answeredCount = questions.filter(question => String(answers[question.id] || '').trim()).length;
  const progress = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  const isStep1Complete = Boolean(
    applicantInfo.hoTen.trim() && applicantInfo.soDienThoai.trim() && applicantInfo.diaChi.trim()
  );
  const isStep2Complete = useMemo(() => {
    if (questions.length === 0) return true;
    const allReqAnswered = requiredQuestions.every(q => Boolean(String(answers[q.id] || '').trim()));
    const allReqImages = requiredImageQuestions.every(q => Boolean(proofImages[q.id]?.serverUrl));
    return allReqAnswered && allReqImages;
  }, [questions.length, requiredQuestions, requiredImageQuestions, answers, proofImages]);
  const isStep3Complete = Boolean(reason.trim());

  const setAnswer = (questionId, value) => setAnswers(current => ({ ...current, [questionId]: value }));

  const handleMultiChoiceToggle = (questionId, optionValue) => {
    const currentStr = String(answers[questionId] || '');
    const currentList = currentStr
      ? currentStr.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const exists = currentList.includes(optionValue);
    const nextList = exists
      ? currentList.filter(item => item !== optionValue)
      : [...currentList, optionValue];
    setAnswer(questionId, nextList.join(', '));
  };

  const handleSelectProofImage = async (questionId, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      showToast('Định dạng tập tin không hợp lệ! Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.', 'error');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showToast('Dung lượng ảnh vượt quá 5MB! Vui lòng chọn ảnh nhỏ hơn 5MB.', 'error');
      event.target.value = '';
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setProofImages(prev => ({
      ...prev,
      [questionId]: {
        previewUrl: localPreview,
        serverUrl: '',
        fileName: file.name,
        uploading: true,
        error: ''
      }
    }));

    try {
      const uploadRes = await apiClient.uploadImage(file);
      if (uploadRes.success && uploadRes.url) {
        setProofImages(prev => ({
          ...prev,
          [questionId]: {
            previewUrl: localPreview,
            serverUrl: uploadRes.url,
            fileName: file.name,
            uploading: false,
            error: ''
          }
        }));
      } else {
        const msg = uploadRes.message || 'Không thể tải ảnh lên máy chủ';
        showToast(msg, 'error');
        setProofImages(prev => {
          const next = { ...prev };
          delete next[questionId];
          return next;
        });
      }
    } catch (err) {
      showToast('Lỗi tải ảnh lên: ' + err.message, 'error');
      setProofImages(prev => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
    } finally {
      event.target.value = '';
    }
  };

  const handleRemoveProofImage = (questionId) => {
    setProofImages(prev => {
      const next = { ...prev };
      if (next[questionId]?.previewUrl) {
        URL.revokeObjectURL(next[questionId].previewUrl);
      }
      delete next[questionId];
      return next;
    });
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (!currentUser) {
      showToast('Vui lòng đăng nhập trước khi gửi hồ sơ nhận nuôi.', 'info');
      navigate('/login');
      return;
    }
    if (!post) {
      showToast('Thú cưng không còn đủ điều kiện nhận nuôi.', 'error');
      return;
    }

    const trimmedName = applicantInfo.hoTen.trim();
    const trimmedPhone = applicantInfo.soDienThoai.trim();
    const trimmedAddress = applicantInfo.diaChi.trim();

    if (!trimmedName) {
      showToast('Vui lòng nhập họ và tên người đăng ký.', 'error');
      return;
    }
    if (!trimmedPhone) {
      showToast('Vui lòng nhập số điện thoại liên hệ.', 'error');
      return;
    }
    if (!/^(0|\+84)[0-9]{9,10}$/.test(trimmedPhone.replace(/[\s.-]/g, ''))) {
      showToast('Số điện thoại không hợp lệ. Vui lòng kiểm tra lại số điện thoại.', 'error');
      return;
    }
    if (!trimmedAddress) {
      showToast('Vui lòng nhập địa chỉ liên hệ.', 'error');
      return;
    }

    const stillUploading = Object.values(proofImages).some(img => img?.uploading);
    if (stillUploading) {
      showToast('Hệ thống đang tải ảnh minh chứng lên máy chủ, vui lòng đợi giây lát!', 'info');
      return;
    }

    const missingAnswer = requiredQuestions.find(question => !String(answers[question.id] || '').trim());
    if (missingAnswer) {
      showToast(`Vui lòng trả lời câu hỏi bắt buộc: "${missingAnswer.noiDung}"`, 'error');
      return;
    }

    const missingImage = requiredImageQuestions.find(
      question => !proofImages[question.id]?.serverUrl
    );
    if (missingImage) {
      showToast(`Vui lòng tải ảnh minh chứng bắt buộc cho câu hỏi: "${missingImage.noiDung}"`, 'error');
      return;
    }

    if (!reason.trim()) {
      showToast('Vui lòng nhập lý do muốn nhận nuôi.', 'error');
      return;
    }

    setSubmitting(true);
    const result = await apiClient.submitAdoptionApplication({
      baiDangId: post.id,
      hoTen: trimmedName,
      soDienThoai: trimmedPhone,
      diaChi: trimmedAddress,
      lyDo: reason.trim(),
      khaoSats: questions
        .filter(question => {
          const hasText = Boolean(String(answers[question.id] || '').trim());
          const hasImg = Boolean(proofImages[question.id]?.serverUrl);
          return hasText || hasImg;
        })
        .map(question => ({
          cauHoiId: question.id,
          cauTraLoi: String(answers[question.id] || '').trim(),
          duongDanAnh: proofImages[question.id]?.serverUrl || null
        }))
    });
    setSubmitting(false);
    if (!result.success) {
      showToast(`Gửi hồ sơ thất bại: ${result.message}`, 'error');
      return;
    }
    refreshProfile().catch(() => { });
    showToast('Đăng ký nhận nuôi đã được gửi thành công.', 'success');
    if (result.data?.id) {
      navigate(`/tai-khoan/don-nhan-nuoi/${result.data.id}`);
    } else {
      navigate('/tai-khoan/don-nhan-nuoi');
    }
  };

  const renderQuestionInput = (question) => {
    const type = String(question.loaiCauHoi || 'TEXT').toUpperCase();
    const options = Array.isArray(question.phuongAnTraLoi) ? question.phuongAnTraLoi : [];
    const currentValue = answers[question.id] || '';

    if (type === 'YES_NO' || type.includes('LUA_CHON')) {
      return (
        <div className="grid grid-cols-2 gap-3">
          {['Có', 'Không'].map((opt) => {
            const active = currentValue === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswer(question.id, opt)}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold transition text-left ${active
                  ? 'bg-[#eaf9f7] border-[#53c9bb] text-[#082b49] ring-2 ring-[#53c9bb]/20'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-[#bfeae4] hover:bg-slate-50/70'
                  }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition ${active ? 'border-[#3eb5a7] bg-[#53c9bb]' : 'border-slate-300 bg-white'
                    }`}
                >
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      );
    }

    if (type === 'SINGLE_CHOICE' && options.length > 0) {
      if (options.length <= 6) {
        const useTwoCols = options.every(opt => String(opt).length <= 36) && options.length >= 2;
        return (
          <div className={`grid gap-2.5 ${useTwoCols ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            {options.map((opt, idx) => {
              const active = currentValue === opt;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswer(question.id, opt)}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm transition text-left ${active
                    ? 'bg-[#eaf9f7] border-[#53c9bb] text-[#082b49] font-semibold ring-2 ring-[#53c9bb]/20'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#bfeae4] hover:bg-slate-50/70'
                    }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition ${active ? 'border-[#3eb5a7] bg-[#53c9bb]' : 'border-slate-300 bg-white'
                      }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>
        );
      }

      return (
        <select
          value={currentValue}
          onChange={event => setAnswer(question.id, event.target.value)}
          required={question.batBuoc}
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-[#53c9bb] transition"
        >
          <option value="">Chọn một phương án</option>
          {options.map((opt, idx) => (
            <option key={idx} value={opt}>{opt}</option>
          ))}
        </select>
      );
    }

    if (type === 'MULTIPLE_CHOICE' && options.length > 0) {
      const selectedItems = String(currentValue)
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const useTwoCols = options.every(opt => String(opt).length <= 36) && options.length >= 2;

      return (
        <div className={`grid gap-2.5 ${useTwoCols ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          {options.map((opt, idx) => {
            const checked = selectedItems.includes(opt);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleMultiChoiceToggle(question.id, opt)}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm transition text-left ${checked
                  ? 'bg-[#eaf9f7] border-[#53c9bb] text-[#082b49] font-semibold ring-2 ring-[#53c9bb]/20'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-[#bfeae4] hover:bg-slate-50/70'
                  }`}
              >
                <span
                  className={`w-4 h-4 rounded-md border flex items-center justify-center flex-shrink-0 transition ${checked ? 'border-[#3eb5a7] bg-[#53c9bb] text-white' : 'border-slate-300 bg-white'
                    }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>
      );
    }

    if (type === 'TEXT') {
      return (
        <input
          type="text"
          value={currentValue}
          onChange={event => setAnswer(question.id, event.target.value)}
          required={question.batBuoc}
          placeholder="Nhập câu trả lời ngắn gọn của bạn"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition"
        />
      );
    }

    return (
      <textarea
        rows="3"
        value={currentValue}
        onChange={event => setAnswer(question.id, event.target.value)}
        required={question.batBuoc}
        placeholder="Nhập câu trả lời chi tiết của bạn"
        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition resize-y"
      />
    );
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#f4f9fb] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-sm px-10 py-12 text-center max-w-md w-full space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#eaf9f7] text-[#3eb5a7] flex items-center justify-center mx-auto">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
          <h2 className="text-lg font-extrabold text-[#082b49]">Đang tải hồ sơ đăng ký</h2>
          <p className="text-sm text-slate-500">Vui lòng đợi trong giây lát để chuẩn bị thông tin thú cưng và bộ câu hỏi khảo sát.</p>
        </div>
      </div>
    );
  }

  if (!pet || !post || error) {
    return (
      <div className="min-h-[70vh] bg-[#f4f9fb] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-sm px-8 py-12 text-center max-w-md w-full space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-[#082b49]">Không thể đăng ký nhận nuôi</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {error || 'Thú cưng hiện không còn khả dụng để đăng ký nhận nuôi.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/nhan-nuoi')}
            className="adoption-primary-btn inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách nhận nuôi</span>
          </button>
        </div>
      </div>
    );
  }

  if (existingApplication) {
    const isRejected = existingApplication.trangThai === 'TU_CHOI';
    return (
      <div className="min-h-[70vh] bg-[#f4f9fb] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-sm p-8 max-w-lg w-full space-y-6 text-center">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto ${isRejected ? 'bg-rose-50 text-rose-500' : 'bg-[#eaf9f7] text-[#3eb5a7]'
              }`}
          >
            {isRejected ? <AlertCircle className="w-9 h-9" /> : <CheckCircle2 className="w-9 h-9" />}
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-[#082b49]">
              {isRejected
                ? `Hồ sơ nhận nuôi bé ${pet.tenThuCung} đã bị từ chối`
                : `Bạn đã đăng ký nhận nuôi bé ${pet.tenThuCung}`}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isRejected
                ? 'Hồ sơ đăng ký trước đó của bạn cho bé này đã bị từ chối nên không thể tiếp tục đăng ký nhận nuôi bé này.'
                : 'Bạn hiện đã có một hồ sơ đăng ký cho bé này trên hệ thống. Vui lòng theo dõi tiến trình trong tài khoản của bạn.'}
            </p>
          </div>
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#f4f9fb] border border-[#e5eef2] text-left">
            <img
              src={pet.hinhAnh || FALLBACK_IMAGE}
              alt={pet.tenThuCung}
              className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-white shadow-xs"
            />
            <div className="min-w-0 flex-1 space-y-1 text-xs">
              <div className="font-extrabold text-[#082b49] text-sm truncate">Bé {pet.tenThuCung}</div>
              <div className="text-slate-600">
                Ngày đăng ký: <strong className="text-slate-800">{existingApplication.ngayGui ? new Date(existingApplication.ngayGui).toLocaleDateString('vi-VN') : 'Đã ghi nhận'}</strong>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold border ${isRejected
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-[#eaf9f7] text-[#082b49] border-[#bfeae4]'
                  }`}
              >
                {APPLICATION_STATUS_LABELS[existingApplication.trangThai] || existingApplication.trangThai || 'Đang xử lý'}
              </span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate(`/nhan-nuoi/${id}`)}
              className="adoption-outline-btn w-full sm:w-auto px-5 py-2.5 text-sm font-bold border inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(
                  existingApplication.id
                    ? `/tai-khoan/don-nhan-nuoi/${existingApplication.id}`
                    : '/tai-khoan/don-nhan-nuoi'
                )
              }
              className="adoption-primary-btn w-full sm:w-auto px-6 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <span>Xem chi tiết đơn đăng ký</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f9fb] py-7 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* BREADCRUMB & TOP BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-[#3eb5a7] font-medium transition cursor-pointer"
            >
              Trang chủ
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => navigate('/nhan-nuoi')}
              className="hover:text-[#3eb5a7] font-medium transition cursor-pointer"
            >
              Nhận nuôi
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => navigate(`/nhan-nuoi/${id}`)}
              className="hover:text-[#3eb5a7] font-medium transition cursor-pointer"
            >
              Bé {pet.tenThuCung}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-[#082b49]">Đăng ký nhận nuôi</span>
          </nav>

          <button
            type="button"
            onClick={() => navigate(`/nhan-nuoi/${id}`)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#082b49] hover:text-[#3eb5a7] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại hồ sơ bé</span>
          </button>
        </div>

        {/* HERO HEADER CARD */}
        <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eaf9f7] border border-[#bfeae4] text-[#2ba597] text-xs font-bold">
                <PawPrint className="w-3.5 h-3.5" />
                <span>Hồ sơ nhận nuôi thú cưng</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#082b49] tracking-tight">
                Đăng ký nhận nuôi bé {pet.tenThuCung}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Hãy hoàn thành thông tin liên hệ và bảng khảo sát chăm sóc bên dưới để Trung tâm PetUp đánh giá mức độ phù hợp và sắp xếp lịch hẹn gặp bé sớm nhất.
              </p>
            </div>

            {/* 3-STEP LIVE CHECKLIST */}
            <div className="grid grid-cols-3 gap-2.5 lg:min-w-[360px]">
              {[
                { num: '1', label: 'Thông tin', done: isStep1Complete },
                { num: '2', label: 'Khảo sát', done: isStep2Complete },
                { num: '3', label: 'Lý do gửi đơn', done: isStep3Complete }
              ].map((s) => (
                <div
                  key={s.num}
                  className={`px-3 py-2.5 rounded-xl border text-center transition ${s.done
                    ? 'bg-[#eaf9f7] border-[#53c9bb] text-[#082b49]'
                    : 'bg-[#f4f9fb] border-[#e5eef2] text-slate-500'
                    }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full mx-auto mb-1 text-xs font-extrabold flex items-center justify-center ${s.done ? 'bg-[#53c9bb] text-white' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                  >
                    {s.done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.num}
                  </div>
                  <span className="text-[11px] font-bold block leading-tight">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MAIN TWO-COLUMN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT STICKY SIDEBAR: PET SUMMARY + ADOPTION PROCESS */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            {/* PET CARD */}
            <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] overflow-hidden">
              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={pet.hinhAnh || FALLBACK_IMAGE}
                  alt={pet.tenThuCung}
                  className="w-full h-full object-cover object-[center_25%]"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#082b49]/70 via-[#082b49]/20 to-transparent" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#2ba597] text-xs font-bold shadow-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đang chờ nhận nuôi</span>
                </span>
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <h2 className="text-xl font-extrabold leading-tight drop-shadow-xs">{pet.tenThuCung}</h2>
                  {post?.tieuDe && (
                    <p className="text-xs text-white/90 truncate mt-0.5">{post.tieuDe}</p>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#f4f9fb] border border-[#e5eef2] space-y-0.5">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <PawPrint className="w-3.5 h-3.5 text-[#3eb5a7]" />
                      Loài
                    </span>
                    <strong className="text-[#082b49] block truncate">{pet.loai || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f4f9fb] border border-[#e5eef2] space-y-0.5">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-[#3eb5a7]" />
                      Giới tính
                    </span>
                    <strong className="text-[#082b49] block truncate">{pet.gioiTinh || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f4f9fb] border border-[#e5eef2] space-y-0.5">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5 text-[#3eb5a7]" />
                      Nhóm tuổi
                    </span>
                    <strong className="text-[#082b49] block truncate">{formatNhomTuoi(pet.nhomTuoi)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f4f9fb] border border-[#e5eef2] space-y-0.5">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-[#3eb5a7]" />
                      Cân nặng
                    </span>
                    <strong className="text-[#082b49] block truncate">
                      {pet.canNang ? `${pet.canNang} kg` : 'Chưa cập nhật'}
                    </strong>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-start gap-2 text-[#082b49] font-medium">
                    <ShieldCheck className="w-4 h-4 text-[#3eb5a7] flex-shrink-0 mt-0.5" />
                    <span>
                      {Array.isArray(pet.danhSachTiemChung) && pet.danhSachTiemChung.length > 0
                        ? `Đã tiêm: ${[...new Set(pet.danhSachTiemChung.map(s => s.tenVacXin).filter(Boolean))].join(', ')}`
                        : 'Đã kiểm tra sức khỏe tại trung tâm'}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <MapPin className="w-4 h-4 text-[#3eb5a7] flex-shrink-0 mt-0.5" />
                    <span>{pet.diaChiCuuHo || 'Trung tâm Cứu trợ PetUp Đà Nẵng'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ADOPTION JOURNEY CARD */}
            <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#082b49]">
                <HeartHandshake className="w-4 h-4 text-[#3eb5a7]" />
                <span>Quy trình sau khi gửi đơn</span>
              </div>
              <ol className="space-y-3">
                {ADOPTION_STEPS.map((item) => (
                  <li key={item.step} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-lg bg-[#eaf9f7] text-[#2ba597] font-extrabold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5">
                      {item.step}
                    </span>
                    <div className="text-xs leading-relaxed">
                      <strong className="text-[#082b49] block">{item.title}</strong>
                      <span className="text-slate-500">{item.desc}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          {/* RIGHT COLUMN: MULTI-CARD REGISTRATION FORM */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
            {/* SECTION 1: APPLICANT INFO */}
            <section className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] p-6 space-y-5">
              <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
                <div className="w-9 h-9 rounded-xl bg-[#eaf9f7] text-[#2ba597] font-extrabold text-sm flex items-center justify-center flex-shrink-0">
                  01
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#082b49]">
                    Thông tin người đăng ký
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Thông tin liên hệ được điền sẵn từ tài khoản, bạn có thể chỉnh sửa trước khi gửi đơn.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#082b49]">
                    Họ và tên <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={applicantInfo.hoTen}
                      onChange={event => setApplicantInfo(prev => ({ ...prev, hoTen: event.target.value }))}
                      placeholder="Nhập họ và tên"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#082b49]">
                    Số điện thoại <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={applicantInfo.soDienThoai}
                      onChange={event => setApplicantInfo(prev => ({ ...prev, soDienThoai: event.target.value }))}
                      placeholder="Nhập số điện thoại liên hệ"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-bold text-[#082b49]">
                    Địa chỉ liên hệ <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={applicantInfo.diaChi}
                      onChange={event => setApplicantInfo(prev => ({ ...prev, diaChi: event.target.value }))}
                      placeholder="Nhập địa chỉ nơi ở hiện tại"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 2: SURVEY QUESTIONS */}
            <section className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#eaf9f7] text-[#2ba597] font-extrabold text-sm flex items-center justify-center flex-shrink-0">
                    02
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#082b49]">
                      Khảo sát điều kiện chăm sóc
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Trả lời trung thực giúp trung tâm tư vấn và chuẩn bị tốt nhất cho bé về nhà mới.
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eaf9f7] border border-[#bfeae4] text-xs font-bold text-[#082b49] self-start sm:self-center flex-shrink-0">
                  <ClipboardList className="w-3.5 h-3.5 text-[#3eb5a7]" />
                  <span>{answeredCount}/{questions.length} câu ({progress}%)</span>
                </div>
              </div>

              {/* PROGRESS BAR */}
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#53c9bb] to-[#2ba597] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              {loadingQuestions ? (
                <div className="py-10 flex items-center justify-center gap-2.5 text-sm text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-[#3eb5a7]" />
                  <span>Đang tải câu hỏi khảo sát...</span>
                </div>
              ) : questions.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-500">
                  Hiện chưa có câu hỏi khảo sát nào. Bạn có thể chuyển sang bước tiếp theo.
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((question, index) => {
                    const imgState = proofImages[question.id];
                    const isImageRequired = Boolean(question.batBuocMinhChung);
                    const isAnswered = Boolean(String(answers[question.id] || '').trim());

                    return (
                      <div
                        key={question.id}
                        className={`p-5 rounded-2xl border transition space-y-3.5 ${isAnswered
                          ? 'bg-white border-[#bfeae4] shadow-[0_2px_10px_rgba(83,201,187,0.08)]'
                          : 'bg-[#fbfdfe] border-[#e5eef2]'
                          }`}
                      >
                        {/* QUESTION TITLE */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#eaf9f7] text-[#2ba597] text-[11px] font-extrabold">
                                Câu {index + 1}
                              </span>
                              {question.batBuoc ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 text-[11px] font-bold">
                                  Bắt buộc
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[11px] font-semibold">
                                  Tùy chọn
                                </span>
                              )}
                              {isAnswered && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2ba597]">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Đã trả lời
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-bold text-[#082b49] leading-relaxed">
                              {question.noiDung}
                              {question.batBuoc && <span className="text-rose-500 ml-1">*</span>}
                            </p>
                          </div>
                        </div>

                        {/* QUESTION INPUT */}
                        <div>{renderQuestionInput(question)}</div>

                        {/* PROOF IMAGE UPLOAD */}
                        <div
                          className={`rounded-xl border p-3.5 text-xs transition ${isImageRequired
                            ? 'bg-amber-50/50 border-amber-200/90'
                            : 'bg-slate-50/70 border-slate-200/70'
                            }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                            <span className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                              <Camera className={`w-4 h-4 ${isImageRequired ? 'text-amber-600' : 'text-slate-500'}`} />
                              <span>
                                Ảnh minh chứng{' '}
                                {isImageRequired ? (
                                  <strong className="text-rose-600">(Bắt buộc *)</strong>
                                ) : (
                                  <span className="text-slate-400 font-normal">(Không bắt buộc)</span>
                                )}
                              </span>
                            </span>
                            <span className="text-[11px] text-slate-400">JPG, PNG, WEBP · Tối đa 5MB</span>
                          </div>

                          {imgState ? (
                            <div className="flex items-center gap-3.5 bg-white p-2.5 rounded-xl border border-slate-200">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewLightbox({
                                    url: imgState.previewUrl || imgState.serverUrl,
                                    title: `Ảnh minh chứng — Câu ${index + 1}`
                                  })
                                }
                                className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 flex-shrink-0 hover:opacity-90 transition cursor-zoom-in"
                                title="Nhấn để phóng to ảnh"
                              >
                                <img
                                  src={imgState.previewUrl || imgState.serverUrl}
                                  alt="Xem trước ảnh minh chứng"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-800 truncate">{imgState.fileName || 'Ảnh đã chọn'}</p>
                                {imgState.uploading ? (
                                  <span className="inline-flex items-center gap-1.5 text-amber-600 font-semibold mt-1">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    Đang tải ảnh lên hệ thống...
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[#2ba597] font-semibold mt-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Đã tải ảnh hợp lệ
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveProofImage(question.id)}
                                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold inline-flex items-center gap-1 transition flex-shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Xóa</span>
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-slate-300 hover:border-[#53c9bb] bg-white hover:bg-[#eaf9f7]/50 cursor-pointer transition text-slate-600 font-semibold">
                              <Upload className="w-4 h-4 text-[#3eb5a7]" />
                              <span>Chọn ảnh minh chứng từ thiết bị</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                onChange={(e) => handleSelectProofImage(question.id, e)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* SECTION 3: REASON & NOTES */}
            <section className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] p-6 space-y-5">
              <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
                <div className="w-9 h-9 rounded-xl bg-[#eaf9f7] text-[#2ba597] font-extrabold text-sm flex items-center justify-center flex-shrink-0">
                  03
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#082b49]">
                    Lý do nhận nuôi
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chia sẻ mong muốn của bạn để trung tâm hiểu rõ hơn về mái ấm mới dành cho bé.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#082b49]">
                    <FileText className="w-3.5 h-3.5 text-[#3eb5a7]" />
                    <span>
                      Lý do muốn nhận nuôi bé <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <textarea
                    rows="4"
                    value={reason}
                    onChange={event => setReason(event.target.value)}
                    placeholder="Nhập lý do bạn mong muốn nhận nuôi bé và kế hoạch chăm sóc"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition resize-y"
                  />
                </div>
              </div>
            </section>

            {/* SUBMIT ACTION BAR */}
            <div className="bg-white rounded-2xl border border-[#e5eef2] shadow-[0_4px_18px_rgba(8,43,73,0.04)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5 text-xs text-slate-600 max-w-md">
                <ShieldCheck className="w-4 h-4 text-[#3eb5a7] flex-shrink-0 mt-0.5" />
                <span>
                  Bằng việc gửi đơn, bạn xác nhận các thông tin trên là chính xác và sẵn sàng đồng hành chăm sóc bé chu đáo.
                </span>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-center gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/nhan-nuoi/${id}`)}
                  className="adoption-outline-btn w-full sm:w-auto px-5 py-2.5 text-sm font-bold border inline-flex items-center justify-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="adoption-primary-btn w-full sm:w-auto px-6 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang gửi hồ sơ...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Gửi đăng ký nhận nuôi</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* LIGHTBOX XEM LỚN ẢNH MINH CHỨNG */}
      {previewLightbox && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewLightbox(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-sm font-bold text-[#082b49] truncate">{previewLightbox.title}</p>
              <button
                type="button"
                onClick={() => setPreviewLightbox(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center max-h-[75vh]">
              <img
                src={previewLightbox.url}
                alt={previewLightbox.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
