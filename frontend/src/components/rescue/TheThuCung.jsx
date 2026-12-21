import React from 'react';
import { CalendarDays, Eye, FilePenLine } from 'lucide-react';
import { formatNhomTuoi } from '../../utils/hoTroThuCung';
import './the-thu-cung.css';

const FALLBACK_PET_IMG =
  'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=700&q=80';

function getPrimaryPetImage(hinhAnh) {
  if (!hinhAnh) return FALLBACK_PET_IMG;
  return String(hinhAnh).split(',')[0].trim() || FALLBACK_PET_IMG;
}

function formatPublishDate(dateVal) {
  if (!dateVal) return 'Đang cập nhật';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal).slice(0, 10);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export default function TheThuCung({
  pet,
  imageUrl,
  publishedDate,
  ageLabel,
  onDetails,
  onApply
}) {
  const displayDate = publishedDate || pet.ngayDangBai || pet.ngayTao || pet.ngayTiepNhan;
  const resolvedAge = ageLabel || formatNhomTuoi(pet.nhomTuoi);
  const genderLabel = pet.gioiTinh === 'Cái' ? 'Cái' : pet.gioiTinh || 'Đực';
  const speciesLabel = pet.loai || 'Thú cưng';

  const metaParts = [
    resolvedAge,
    pet.canNang ? `${pet.canNang} kg` : null
  ].filter(Boolean);

  const handleDetail = (e) => {
    e?.stopPropagation();
    onDetails?.(pet);
  };

  const handleApply = (e) => {
    e?.stopPropagation();
    if (onApply) {
      onApply(pet, e);
    } else {
      onDetails?.(pet);
    }
  };

  return (
    <article className="petup-petcard group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-all duration-200 hover:border-[#bfeae4] hover:shadow-md">
      <div
        className="petup-petcard-media relative aspect-square w-full cursor-pointer overflow-hidden bg-slate-50"
        onClick={handleDetail}
      >
        <img
          src={getPrimaryPetImage(imageUrl || pet.hinhAnh)}
          alt={pet.tenThuCung}
          loading="lazy"
          className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 ease-out group-hover:scale-[1.06]"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_PET_IMG;
          }}
        />

        {/* Lớp phủ và 2 icon thao tác hiện lên khi di chuột vào (đồng bộ thẻ sản phẩm) */}
        <div className="absolute inset-0 flex items-center justify-center gap-2.5 bg-[#082b49]/25 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            onClick={handleDetail}
            title="Xem chi tiết thú cưng"
            aria-label="Xem chi tiết thú cưng"
            className="petup-petcard-quick-btn inline-flex h-10 w-10 translate-y-2 items-center justify-center rounded-lg bg-white text-[#082b49] shadow-sm transition-all duration-200 hover:bg-[#2ba597] hover:text-white group-hover:translate-y-0 group-focus-within:translate-y-0"
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleApply}
            title="Đăng ký nhận nuôi"
            aria-label="Đăng ký nhận nuôi"
            className="petup-petcard-quick-btn inline-flex h-10 w-10 translate-y-2 items-center justify-center rounded-lg bg-white text-[#082b49] shadow-sm transition-all duration-200 hover:bg-[#2ba597] hover:text-white group-hover:translate-y-0 group-focus-within:translate-y-0"
          >
            <FilePenLine className="h-4 w-4" />
          </button>
        </div>

        <span className="absolute left-2 top-2 z-10 rounded-md bg-white/90 px-2 py-0.5 text-xs font-semibold text-[#082b49] shadow-xs backdrop-blur-[2px]">
          {speciesLabel} · {genderLabel}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-xs text-slate-500" title={metaParts.join(' · ') || undefined}>
          {metaParts.join(' · ') || 'Đang cập nhật'}
        </p>

        <h3
          className="mt-1 truncate cursor-pointer text-sm sm:text-base font-bold leading-5 text-[#082b49] transition-colors hover:text-[#2ba597]"
          title={pet.tenThuCung}
          onClick={handleDetail}
        >
          {pet.tenThuCung}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div
            className="min-w-0 flex items-center gap-1.5 text-xs font-medium text-slate-500"
            title={`Ngày đăng: ${formatPublishDate(displayDate)}`}
          >
            <CalendarDays className="h-3.5 w-3.5 flex-shrink-0 text-[#2ba597]" />
            <span className="truncate">{formatPublishDate(displayDate)}</span>
          </div>

          <button
            type="button"
            onClick={handleApply}
            title="Đăng ký nhận nuôi"
            aria-label="Đăng ký nhận nuôi"
            className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-[#bfeae4] bg-[#eaf9f7] text-[#2ba597] transition-colors hover:border-[#2ba597] hover:bg-[#2ba597] hover:text-white"
          >
            <FilePenLine className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
