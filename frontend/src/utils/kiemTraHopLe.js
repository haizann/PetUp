// Quy chuẩn kiểm tra định dạng Email & Số điện thoại Việt Nam (đồng bộ 100% với Backend ValidationUtils)

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;

export function cleanPhone(raw) {
  return String(raw || '').replace(/[\s.-]/g, '').trim();
}

export function validateEmail(raw, { required = true } = {}) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return required ? 'Email không được để trống' : '';
  }
  if (trimmed.length > 254 || trimmed.includes('..') || !EMAIL_REGEX.test(trimmed)) {
    return 'Email không đúng định dạng (vd: ten@domain.com)';
  }
  return '';
}

export function validatePhone(raw, { required = false } = {}) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return required ? 'Số điện thoại không được để trống' : '';
  }
  const cleaned = cleanPhone(trimmed);
  if (!VN_PHONE_REGEX.test(cleaned)) {
    return 'Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84)';
  }
  return '';
}
