import React, { useState, useRef } from 'react';
import { Upload, Camera, X, CheckCircle2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useToast } from '../../contexts/ThongBaoContext';

export default function ImageUpload({
  value,
  onChange,
  label = 'Hình ảnh',
  required = false,
  aspectRatio = 'video' // 'video' | 'square'
}) {
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Kiểm tra định dạng ảnh
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chỉ chọn tập tin hình ảnh (JPG, PNG, WEBP, GIF)', 'warning');
      return;
    }

    setFileName(file.name);
    setUploading(true);

    // 1. Tạo data URL ngay lập tức để người dùng xem trước tức thì
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result;
      // Cập nhật preview trước
      onChange(dataUrl);

      // 2. Tải ảnh lên backend thật
      try {
        const res = await apiClient.uploadImage(file);
        if (res.success && res.url) {
          onChange(res.url);
        }
      } catch (err) {
        console.warn('Backend upload chưa sẵn sàng, dùng ảnh preview:', err);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    onChange('');
    setFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-semibold text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {value ? (
        <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center max-h-56">
          <img
            src={value}
            alt="Ảnh xem trước"
            className="w-full h-44 object-cover"
          />
          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-white text-slate-800 rounded-lg text-xs font-semibold hover:bg-slate-100 shadow transition flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Đổi ảnh khác</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="p-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 shadow transition"
              title="Gỡ ảnh"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {uploading && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang tải lên máy chủ...</span>
            </div>
          )}
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-5 text-center cursor-pointer bg-slate-50/60 hover:bg-emerald-50/20 transition group flex flex-col items-center justify-center gap-2"
        >
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-700">
              Bấm vào đây để tải ảnh từ máy tính
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Hỗ trợ PNG, JPG, WEBP dung lượng tối đa 10MB
            </p>
          </div>
        </div>
      )}

      {fileName && (
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="truncate">Đã chọn: {fileName}</span>
        </div>
      )}
    </div>
  );
}

