import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Heart,
  HeartPulse,
  House,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Package,
  PawPrint,
  Phone,
  ShieldCheck,
  Sparkles,
  Utensils
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import ThongBaoNoiTuyen from '../../components/common/ThongBaoNoiTuyen';
import { validatePhone } from '../../utils/kiemTraHopLe';

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000, 1000000];

function formatCardNumberDisplay(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 19);
  if (!digits) return '•••• •••• •••• ••••';
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export default function TrangQuyenGop({ donations = [], currentUser, onRefreshDonations, showToast }) {
  const [selectedAmount, setSelectedAmount] = useState(100000);
  const [customAmount, setCustomAmount] = useState('');
  const [donorName, setDonorName] = useState(currentUser?.hoTen || '');
  const [donorPhone, setDonorPhone] = useState(currentUser?.soDienThoai || '');
  const [donorNote, setDonorNote] = useState('');

  // 1: Nhập thông tin quyên góp | 2: Nhập thẻ NCB | 3: Nhập OTP | 4: Thành công
  const [step, setStep] = useState(1);
  const [pendingDonation, setPendingDonation] = useState(null);
  const [soThe, setSoThe] = useState('');
  const [tenChuThe, setTenChuThe] = useState('');
  const [ngayPhatHanh, setNgayPhatHanh] = useState('');
  const [maOtp, setMaOtp] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const amount = customAmount ? Number(customAmount) : selectedAmount;
  const confirmedDonations = donations.filter((item) => item.trangThai === 'DA_XAC_NHAN');
  const totalRaised = confirmedDonations.reduce((sum, item) => sum + (Number(item.soTien) || 0), 0);
  const recentDonations = useMemo(() => donations.slice(0, 8), [donations]);

  const handleStartNcbDonation = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!donorName.trim()) {
      setFormError('Vui lòng nhập họ tên người ủng hộ.');
      return showToast?.('Vui lòng nhập tên người ủng hộ', 'error');
    }
    if (!amount || amount < 10000) {
      setFormError('Số tiền ủng hộ tối thiểu là 10.000 ₫.');
      return showToast?.('Số tiền ủng hộ tối thiểu là 10.000 ₫', 'error');
    }
    const phoneErr = validatePhone(donorPhone, { required: false });
    if (phoneErr) {
      setFormError(phoneErr);
      return showToast?.(phoneErr, 'error');
    }

    setSubmitting(true);
    try {
      const result = await apiClient.createDonation({
        hoTen: donorName.trim(),
        soDienThoai: donorPhone.trim(),
        loaiUngHo: 'TIEN',
        soTien: amount,
        noiDungUngHo: donorNote.trim() || 'Ủng hộ quỹ cứu trợ PetUp',
        phuongThuc: 'NCB'
      });

      if (!result.success || !result.data?.id) {
        const msg = result.message || 'Không thể khởi tạo giao dịch quyên góp.';
        setFormError(msg);
        showToast?.(msg, 'error');
        return;
      }

      setPendingDonation({
        id: result.data.id,
        amount,
        name: donorName.trim()
      });
      setStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCardContinue = (e) => {
    e.preventDefault();
    setFormError('');
    const cleanCard = soThe.replace(/[\s-]/g, '').trim();
    const cleanHolder = tenChuThe.trim().replace(/\s+/g, ' ').toUpperCase();
    const cleanDate = ngayPhatHanh.trim();

    if (!cleanCard) {
      setFormError('Vui lòng nhập số thẻ NCB.');
      return;
    }
    if (!/^970419\d{10,13}$/.test(cleanCard)) {
      setFormError('Số thẻ NCB không hợp lệ. Vui lòng kiểm tra lại số thẻ.');
      return;
    }
    if (cleanHolder.length < 2) {
      setFormError('Vui lòng nhập tên chủ thẻ không dấu in trên thẻ.');
      return;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cleanDate)) {
      setFormError('Ngày phát hành không đúng định dạng MM/YY.');
      return;
    }

    setStep(3);
  };

  const handleConfirmOtp = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!pendingDonation?.id) return;
    if (!/^\d{6}$/.test(maOtp.trim())) {
      setFormError('Vui lòng nhập mã xác thực OTP gồm 6 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.payDonationWithNcb(pendingDonation.id, {
        soThe: soThe.replace(/[\s-]/g, '').trim(),
        tenChuThe: tenChuThe.trim().toUpperCase(),
        ngayPhatHanh: ngayPhatHanh.trim(),
        maOtp: maOtp.trim()
      });

      if (res.success && res.data) {
        setStep(4);
        showToast?.('Cảm ơn bạn! Thanh toán quyên góp qua Ngân hàng NCB thành công.', 'success');
        onRefreshDonations?.();
      } else {
        const msg = res.message || 'Xác thực giao dịch NCB thất bại.';
        setFormError(msg);
        showToast?.(msg, 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetDonation = () => {
    setStep(1);
    setPendingDonation(null);
    setSoThe('');
    setTenChuThe('');
    setNgayPhatHanh('');
    setMaOtp('');
    setFormError('');
  };

  return (
    <div className="donation-page-redesign" style={{ background: '#f8f9fa' }}>
      <header
        className="shelter-page-banner"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1800&q=85)'
        }}
      >
        <div className="shelter-page-banner-overlay" />
        <div className="shelter-page-banner-inner">
          <div className="shelter-page-banner-copy">
            <span className="shelter-hero-eyebrow">Chung tay cứu trợ</span>
            <h1>Lan tỏa yêu thương cùng PetUp</h1>
            <p>
              Một khoản đóng góp nhỏ có thể mang đến bữa ăn đủ đầy, ca điều trị kịp thời và cơ hội tìm thấy mái ấm cho các bé.
            </p>
          </div>
          <button
            type="button"
            className="shelter-btn shelter-btn--gold"
            onClick={() => document.getElementById('donation-form')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Quyên góp ngay <ArrowRight size={16} />
          </button>
        </div>
      </header>

      <section id="donation-purpose" className="donation-purpose-section">
        <div className="donation-heading-centered"><span className="donation-section-kicker">ĐÓNG GÓP CỦA BẠN ĐƯỢC DÙNG ĐỂ</span><h2>Trao cơ hội sống tốt hơn</h2><p>PetUp tiếp nhận và sử dụng nguồn hỗ trợ cho những nhu cầu thiết yếu trong quá trình cứu hộ, điều trị và chăm sóc.</p></div>
        <div className="donation-purpose-grid">
          <article><span><HeartPulse size={30} /></span><h3>Điều trị thú cưng</h3><p>Hỗ trợ khám, chữa bệnh và phục hồi cho các bé bị thương hoặc cần chăm sóc y tế.</p></article>
          <article><span><Utensils size={30} /></span><h3>Cung cấp thức ăn</h3><p>Duy trì những bữa ăn đủ chất trong thời gian các bé ở tại trung tâm.</p></article>
          <article><span><Sparkles size={30} /></span><h3>Chăm sóc và phục hồi</h3><p>Vệ sinh, tiêm phòng và chăm sóc để các bé khỏe mạnh, tự tin hơn.</p></article>
          <article><span><House size={30} /></span><h3>Nơi ở an toàn</h3><p>Góp phần duy trì không gian sinh hoạt sạch sẽ, an toàn cho chó mèo cứu hộ.</p></article>
        </div>
      </section>

      <section id="donation-form" className="donation-method-section">
        <div className="donation-heading-centered">
          <span className="donation-section-kicker">ĐỒNG HÀNH CÙNG PETUP</span>
          <h2>Quyên góp tiền qua Ngân hàng NCB</h2>
        </div>

        <div className="donation-method-grid">
          <div className="donation-money-card">
            <div className="donation-card-heading">
              <span className="donation-card-icon"><Landmark size={21} /></span>
              <div>
                <h3>Quyên góp trực tuyến qua Ngân hàng NCB</h3>
                <p>Thanh toán trực tuyến bằng thẻ nội địa Ngân hàng Quốc Dân (NCB).</p>
              </div>
            </div>

            {formError && (
              <ThongBaoNoiTuyen type="error" message={formError} className="mb-4" />
            )}

            {step === 1 && (
              <form onSubmit={handleStartNcbDonation} className="donation-form">
                <label>Mức ủng hộ gợi ý</label>
                <div className="donation-amounts">
                  {PRESET_AMOUNTS.map((value) => (
                    <button
                      type="button"
                      key={value}
                      className={selectedAmount === value && !customAmount ? 'active' : ''}
                      onClick={() => {
                        setSelectedAmount(value);
                        setCustomAmount('');
                      }}
                    >
                      {value.toLocaleString('vi-VN')} ₫
                    </button>
                  ))}
                </div>

                <label>Số tiền tùy chọn (VNĐ)</label>
                <input
                  type="number"
                  min="10000"
                  value={customAmount}
                  onChange={(event) => {
                    setCustomAmount(event.target.value);
                    setSelectedAmount(null);
                  }}
                  placeholder="Nhập số tiền ủng hộ"
                />

                <div className="donation-form-two-col">
                  <div>
                    <label>Họ tên *</label>
                    <input
                      value={donorName}
                      onChange={(event) => setDonorName(event.target.value)}
                      required
                      placeholder="Nhập họ và tên"
                    />
                  </div>
                  <div>
                    <label>Số điện thoại</label>
                    <input
                      value={donorPhone}
                      onChange={(event) => setDonorPhone(event.target.value)}
                      placeholder="Nhập số điện thoại"
                    />
                  </div>
                </div>

                <label>Nội dung ủng hộ</label>
                <textarea
                  rows="3"
                  value={donorNote}
                  onChange={(event) => setDonorNote(event.target.value)}
                  placeholder="Nhập lời nhắn hoặc nội dung ủng hộ"
                />

                <label>Phương thức thanh toán</label>
                <div className="p-3.5 rounded-xl border-2 border-blue-200 bg-blue-50/60 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <strong className="text-slate-900 block text-sm">Ngân hàng Quốc Dân (NCB)</strong>
                    <span className="text-slate-600">Thanh toán bằng thẻ nội địa NCB</span>
                  </div>
                </div>

                <button type="submit" className="donation-submit-btn" disabled={submitting}>
                  {submitting
                    ? 'Đang khởi tạo giao dịch NCB...'
                    : `Tiếp tục thanh toán NCB (${(amount || 0).toLocaleString('vi-VN')} ₫)`}
                </button>
              </form>
            )}

            {step === 2 && pendingDonation && (
              <form onSubmit={handleCardContinue} className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-500 block">Người ủng hộ: <strong className="text-slate-900">{pendingDonation.name}</strong></span>
                    <span className="text-slate-500">Số tiền quyên góp:</span>
                  </div>
                  <strong className="text-lg font-extrabold text-blue-700">
                    {Number(pendingDonation.amount).toLocaleString('vi-VN')} ₫
                  </strong>
                </div>

                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 text-sm">Bước 1/2: Nhập thông tin thẻ NCB</h4>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số thẻ NCB *</label>
                  <input
                    type="text"
                    value={soThe}
                    onChange={(e) => setSoThe(e.target.value)}
                    placeholder="Nhập số thẻ nội địa NCB"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tên chủ thẻ (không dấu) *</label>
                    <input
                      type="text"
                      value={tenChuThe}
                      onChange={(e) => setTenChuThe(e.target.value.toUpperCase())}
                      placeholder="Nhập tên in trên thẻ"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase text-sm focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Ngày phát hành (MM/YY) *</label>
                    <input
                      type="text"
                      value={ngayPhatHanh}
                      onChange={(e) => setNgayPhatHanh(e.target.value)}
                      placeholder="MM/YY"
                      maxLength={5}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setFormError(''); setStep(1); }}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" /> Quay lại
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold inline-flex items-center gap-1.5 shadow-sm transition"
                  >
                    <span>Tiếp tục nhập OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 3 && pendingDonation && (
              <form onSubmit={handleConfirmOtp} className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Ngân hàng:</span>
                    <strong className="text-slate-900">Ngân hàng Quốc Dân (NCB)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Số thẻ:</span>
                    <strong className="font-mono text-slate-900">{formatCardNumberDisplay(soThe)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Số tiền quyên góp:</span>
                    <strong className="text-blue-700 text-sm">{Number(pendingDonation.amount).toLocaleString('vi-VN')} ₫</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 text-sm">Bước 2/2: Xác thực mã OTP</h4>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mã xác thực OTP (6 chữ số) *</label>
                  <input
                    type="text"
                    value={maOtp}
                    onChange={(e) => setMaOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Nhập mã OTP gồm 6 chữ số"
                    maxLength={6}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 font-mono text-center text-lg tracking-[0.4em] font-bold focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => { setFormError(''); setStep(2); }}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" /> Sửa thẻ
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                    <span>{submitting ? 'Đang xác thực...' : 'Xác nhận thanh toán'}</span>
                  </button>
                </div>
              </form>
            )}

            {step === 4 && pendingDonation && (
              <div className="donation-success-panel">
                <CheckCircle2 size={44} />
                <h3>Quyên góp thành công qua Ngân hàng NCB!</h3>
                <p>
                  Cảm ơn <strong>{pendingDonation.name}</strong> đã ủng hộ{' '}
                  <strong>{Number(pendingDonation.amount).toLocaleString('vi-VN')} ₫</strong> cho các bé tại PetUp.
                  Khoản đóng góp của bạn đã được ghi nhận công khai bên dưới.
                </p>
                <button type="button" onClick={handleResetDonation}>
                  Quyên góp thêm
                </button>
              </div>
            )}
          </div>

          <aside className="donation-bank-card">
            <div className="donation-card-heading">
              <span className="donation-card-icon"><CreditCard size={21} /></span>
              <div>
                <h3>Cổng Ngân hàng NCB</h3>
                <p>Hỗ trợ thanh toán thẻ ATM nội địa NCB nhanh chóng, an toàn.</p>
              </div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 shadow-md space-y-5 my-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold tracking-widest uppercase opacity-90">NCB • NAPAS</span>
                <Landmark className="w-5 h-5 opacity-90" />
              </div>
              <div className="font-mono text-base sm:text-lg tracking-wider font-bold">
                {formatCardNumberDisplay(soThe)}
              </div>
              <div className="flex items-end justify-between text-[11px]">
                <div>
                  <span className="block opacity-75 uppercase">Chủ thẻ</span>
                  <strong className="text-xs tracking-wide">{tenChuThe || 'CHỦ THẺ'}</strong>
                </div>
                <div className="text-right">
                  <span className="block opacity-75 uppercase">Ngày PH</span>
                  <strong className="font-mono text-xs">{ngayPhatHanh || 'MM/YY'}</strong>
                </div>
              </div>
            </div>

            <div className="donation-bank-details">
              <span>Ngân hàng tiếp nhận<strong>Ngân hàng Quốc Dân (NCB)</strong></span>
              <span>Đơn vị thụ hưởng<strong>Quỹ Cứu Trợ Thú Cưng PetUp</strong></span>
              <span>Loại thẻ hỗ trợ<strong>Thẻ ATM nội địa NAPAS</strong></span>
              <span>Bảo mật giao dịch<strong>Xác thực OTP 2 lớp (SSL/TLS)</strong></span>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <span>Mọi khoản quyên góp đều được ghi nhận minh bạch và sử dụng trực tiếp cho công tác cứu trợ, chăm sóc thú cưng tại PetUp.</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="donation-in-kind-section">
        <div className="donation-in-kind-copy">
          <span className="donation-section-kicker">QUYÊN GÓP HIỆN VẬT</span>
          <h2>Món quà thiết thực cho các bé</h2>
          <p>Nếu bạn muốn gửi hiện vật, PetUp trân trọng tiếp nhận các vật dụng phù hợp với nhu cầu chăm sóc tại trung tâm.</p>
          <div className="donation-kind-list">
            <span><Utensils size={18} /> Thức ăn chó mèo</span>
            <span><Package size={18} /> Vật dụng chăm sóc, vệ sinh</span>
            <span><Heart size={18} /> Chăn, đệm và vật phẩm cần thiết</span>
          </div>
          <div className="donation-contact-note">
            <MapPin size={18} />
            <div>
              <strong>Mang hiện vật đến trung tâm</strong>
              <small>48 Cao Thắng, Hải Châu, Đà Nẵng</small>
              <small><Phone size={13} /> 07630137553 (24/7)</small>
            </div>
          </div>
        </div>
        <div className="donation-kind-art">
          <span><Utensils size={35} /></span>
          <span><Package size={35} /></span>
          <span><Sparkles size={35} /></span>
          <div>Trao tặng đúng nhu cầu<br />giúp PetUp chăm sóc tốt hơn</div>
        </div>
      </section>

      <section className="donation-transparency-section">
        <div className="donation-heading-centered">
          <span className="donation-section-kicker">MINH BẠCH QUYÊN GÓP</span>
          <h2>Danh sách đóng góp gần đây</h2>
        </div>
        <div className="donation-real-stats">
          <div><ShieldCheck size={22} /><strong>{totalRaised ? `${totalRaised.toLocaleString('vi-VN')} ₫` : '0 ₫'}</strong><span>Tổng tiền đã xác nhận</span></div>
          <div><Heart size={22} /><strong>{confirmedDonations.length || 0}</strong><span>Lượt quyên góp</span></div>
        </div>
        <div className="donation-history">
          {recentDonations.length === 0 ? (
            <p>Chưa có dữ liệu quyên góp.</p>
          ) : (
            recentDonations.map((item) => (
              <div key={item.id}>
                <span>{item.hoTen || 'Nhà hảo tâm'}</span>
                <b>{Number(item.soTien) ? `${Number(item.soTien).toLocaleString('vi-VN')} ₫` : 'Hiện vật'}</b>
                <small>{item.trangThai === 'DA_XAC_NHAN' ? 'Đã xác nhận' : 'Chờ xác nhận'}</small>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
