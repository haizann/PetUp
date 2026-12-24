// Pure Real API Client for PetUp (Kết nối Backend Spring Boot cổng 8080)
import { notifyLocalMutation } from './dongBoThoiGianThuc';

const API_BASE_URL = '/api';
const TOKEN_KEY = 'petup_token';
const REFRESH_TOKEN_KEY = 'petup_refresh_token';
const USER_KEY = 'petup_current_user';

let refreshPromise = null;

const persistAuthSession = (data) => {
  if (!data) return;
  if (data.accessToken) {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
  }
  if (data.refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
  }
  const existing = apiClient.getCurrentUser() || {};
  const normalizedUser = {
    ...existing,
    id: data.id || data.nguoiDungId || existing.id,
    nguoiDungId: data.nguoiDungId || data.id || existing.nguoiDungId,
    tenDangNhap: data.tenDangNhap ?? existing.tenDangNhap,
    email: data.email ?? existing.email,
    hoTen: data.hoTen ?? existing.hoTen,
    soDienThoai: data.soDienThoai ?? existing.soDienThoai,
    diaChi: data.diaChi ?? existing.diaChi,
    ngaySinh: data.ngaySinh ?? existing.ngaySinh,
    gioiTinh: data.gioiTinh ?? existing.gioiTinh,
    vaiTro: data.vaiTro ?? existing.vaiTro,
    trangThai: data.trangThai ?? existing.trangThai,
    anhDaiDien: data.anhDaiDien ?? existing.anhDaiDien,
    daLienKetGoogle: data.daLienKetGoogle ?? existing.daLienKetGoogle ?? false,
    googleEmail: data.googleEmail ?? existing.googleEmail ?? null,
    nhaCungCapDangNhap: data.nhaCungCapDangNhap ?? existing.nhaCungCapDangNhap ?? 'LOCAL',
    coMatKhau: data.coMatKhau ?? existing.coMatKhau ?? true,
    ngayTao: data.ngayTao ?? existing.ngayTao,
    ngayCapNhat: data.ngayCapNhat ?? existing.ngayCapNhat,
  };
  localStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
  return normalizedUser;
};

const clearAuthSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem('petup_admin_role');
  localStorage.removeItem('petup_user');
};

const getHeaders = (includeAuth = true) => {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (includeAuth) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
};

const tryRefreshAccessToken = async () => {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    return null;
  }
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Refresh-Token': refreshToken,
          },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearAuthSession();
          window.dispatchEvent(new CustomEvent('petup:auth-expired'));
          return null;
        }
        const json = await res.json().catch(() => ({}));
        if (json?.data?.accessToken) {
          persistAuthSession(json.data);
          return json.data.accessToken;
        }
        clearAuthSession();
        window.dispatchEvent(new CustomEvent('petup:auth-expired'));
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
};

const fetchWithAuth = async (url, options = {}, includeAuth = true) => {
  const opts = {
    ...options,
    headers: {
      ...getHeaders(includeAuth),
      ...(options.headers || {}),
    },
  };
  let res = await fetch(url, opts);

  const isAuthPublicEndpoint =
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/google') ||
    url.includes('/auth/refresh-token') ||
    url.includes('/auth/forgot-password') ||
    url.includes('/auth/reset-password');

  if (res.status === 401 && includeAuth && !isAuthPublicEndpoint && localStorage.getItem(REFRESH_TOKEN_KEY)) {
    const newAccessToken = await tryRefreshAccessToken();
    if (newAccessToken) {
      res = await fetch(url, {
        ...opts,
        headers: {
          ...opts.headers,
          Authorization: `Bearer ${newAccessToken}`,
        },
      });
    }
  }
  if (res.ok) {
    const method = (opts.method || 'GET').toUpperCase();
    if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
      notifyLocalMutation(url, method);
    }
  }
  return res;
};

const handleResponse = async (res, { isAuthAction = false } = {}) => {
  const json = await res.json().catch(() => ({}));

  if (res.status === 401) {
    if (!isAuthAction) {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent('petup:auth-expired'));
    }
    const err = new Error(json.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    err.status = 401;
    err.fieldErrors = json.fieldErrors;
    throw err;
  }

  if (!res.ok) {
    const firstFieldError = json.fieldErrors ? Object.values(json.fieldErrors)[0] : null;
    const msg = json.message || firstFieldError || `Lỗi máy chủ (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.fieldErrors = json.fieldErrors;
    throw err;
  }
  return json;
};

const buildQueryString = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'ALL') {
      if (Array.isArray(value)) {
        value.forEach((v) => {
          if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
            query.append(key, v);
          }
        });
      } else {
        query.append(key, value);
      }
    }
  });
  const s = query.toString();
  return s ? `?${s}` : '';
};

export const apiClient = {
  // Upload file hình ảnh lên backend
  async uploadImage(file) {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('petup_token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data, url: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Check backend server status
  async checkBackendHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung`, { method: 'GET' });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  // Auth APIs
  async login(tenDangNhapOrEmail, matKhau) {
    try {
      const identifier = String(tenDangNhapOrEmail || '').trim();
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: getHeaders(false),
        body: JSON.stringify({
          identifier,
          tenDangNhap: identifier,
          email: identifier,
          matKhau,
        }),
      });
      const json = await handleResponse(res, { isAuthAction: true });
      const user = persistAuthSession(json.data);
      return { success: true, data: user || json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async register(userData) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: getHeaders(false),
        body: JSON.stringify(userData),
      });
      const json = await handleResponse(res, { isAuthAction: true });
      const user = persistAuthSession(json.data);
      return { success: true, data: user || json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async loginWithGoogle(idToken) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: getHeaders(false),
        body: JSON.stringify({ idToken }),
      });
      const json = await handleResponse(res, { isAuthAction: true });
      const user = persistAuthSession(json.data);
      return { success: true, data: user || json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async getGoogleAuthConfig() {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/google-config`, {
        method: 'GET',
        headers: getHeaders(false),
      });
      const json = await handleResponse(res, { isAuthAction: true });
      return { success: true, data: json.data || { enabled: false, clientId: '' } };
    } catch (e) {
      return { success: false, data: { enabled: false, clientId: '' }, message: e.message };
    }
  },

  async forgotPassword(identifier) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: getHeaders(false),
        body: JSON.stringify({ identifier: String(identifier || '').trim() }),
      });
      const json = await handleResponse(res, { isAuthAction: true });
      return { success: true, message: json.message || json.data };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async resetPassword(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: getHeaders(false),
        body: JSON.stringify(payload),
      });
      const json = await handleResponse(res, { isAuthAction: true });
      return { success: true, message: json.message };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async getProfile() {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/auth/me`, { method: 'GET' }, true);
      const json = await handleResponse(res);
      const user = persistAuthSession(json.data);
      return { success: true, data: user || json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateMyProfile(profileData) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/nguoi-dung/profile`, {
        method: 'PUT',
        body: JSON.stringify(profileData),
      }, true);
      const json = await handleResponse(res);
      const user = persistAuthSession(json.data);
      return { success: true, data: user || json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async changeMyPassword(passwordData) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/nguoi-dung/profile/password`, {
        method: 'PUT',
        body: JSON.stringify(passwordData),
      }, true);
      const json = await handleResponse(res);
      const user = persistAuthSession(json.data);
      return { success: true, data: user || json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  getCurrentUser() {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  },

  hasStoredSession() {
    return Boolean(localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY));
  },

  async logout() {
    const token = localStorage.getItem(TOKEN_KEY);
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    clearAuthSession();
    try {
      if (token || refreshToken) {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (refreshToken) headers['Refresh-Token'] = refreshToken;
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      // Đã xóa phiên ở client an toàn
    }
  },

  // ==========================================
  // 🐾 HOẠT ĐỘNG CỨU TRỢ (QUẢN LÝ & ADMIN)
  // ==========================================

  // 1. Thú cưng
  async getPets() {
    const token = localStorage.getItem('petup_token');
    try {
      const url = token ? `${API_BASE_URL}/thu-cung/all` : `${API_BASE_URL}/thu-cung`;
      const res = await fetch(url, { headers: getHeaders(!!token) });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      // Không thay thế lỗi của tài khoản quản trị bằng danh sách công khai
      // (danh sách công khai chỉ chứa thú đang chờ nhận nuôi).
      return { success: false, message: e.message, data: [] };
    }
  },

  async getAdoptionPets(params = {}) {
    try {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== 'ALL') query.set(key, value);
      });
      const res = await fetch(`${API_BASE_URL}/thu-cung/nhan-nuoi?${query.toString()}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async getPet(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung/${id}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async getPetsByStatus(trangThai) {
    try {
      const token = localStorage.getItem('petup_token');
      const res = await fetch(`${API_BASE_URL}/thu-cung/trang-thai/${encodeURIComponent(trangThai)}`, {
        headers: getHeaders(!!token)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getPetPublicStats() {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung/thong-ke`);
      if (res.ok) {
        const json = await res.json();
        if (json?.success !== false && json?.data) {
          return {
            success: true,
            data: {
              dangChamSoc: Number(json.data.dangChamSoc) || 0,
              daCoMaiAm: Number(json.data.daCoMaiAm) || 0,
              dangTimChu: Number(json.data.dangTimChu) || 0,
            }
          };
        }
      }
    } catch {
      // Fallback sang endpoint công khai theo từng trạng thái bên dưới
    }

    try {
      const [dieuTriRes, choKhamRes, choKhamLaiRes, daNhanNuoiRes, choNhanNuoiRes] = await Promise.all([
        this.getPetsByStatus('DANG_DIEU_TRI'),
        this.getPetsByStatus('CHO_KHAM'),
        this.getPetsByStatus('CHO_KHAM_LAI'),
        this.getPetsByStatus('DA_DUOC_NHAN_NUOI'),
        this.getPetsByStatus('DANG_CHO_NHAN_NUOI'),
      ]);
      return {
        success: true,
        data: {
          dangChamSoc: (dieuTriRes.data?.length || 0) + (choKhamRes.data?.length || 0) + (choKhamLaiRes.data?.length || 0),
          daCoMaiAm: daNhanNuoiRes.data?.length || 0,
          dangTimChu: choNhanNuoiRes.data?.length || 0,
        }
      };
    } catch (e) {
      return {
        success: false,
        message: e.message,
        data: { dangChamSoc: 0, daCoMaiAm: 0, dangTimChu: 0 }
      };
    }
  },

  async createPet(petData) {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(petData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updatePet(id, petData) {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(petData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deletePet(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 2. Bài đăng nhận nuôi
  async getBaiDang() {
    try {
      const token = localStorage.getItem('petup_token');
      const url = token ? `${API_BASE_URL}/bai-dang/all` : `${API_BASE_URL}/bai-dang`;
      const res = await fetch(url, { headers: getHeaders(!!token) });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      try {
        const publicRes = await fetch(`${API_BASE_URL}/bai-dang`);
        const json = await publicRes.json();
        return { success: true, data: json.data || [] };
      } catch (err) {
        return { success: false, message: e.message, data: [] };
      }
    }
  },

  async createBaiDang(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/bai-dang`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateBaiDang(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/bai-dang/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteBaiDang(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/bai-dang/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 3. Hồ sơ nhận nuôi
  async getAdoptions() {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getChiTietPhieuKhaoSat(hoSoId) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/${hoSoId}/phieu-khao-sat`, {
        headers: getHeaders()
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async approveAdoption(id, lyDoHuy = '') {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/${id}/duyet?lyDoHuy=${encodeURIComponent(lyDoHuy)}`, {
        method: 'PATCH',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async rejectAdoption(id, lyDoHuy = '') {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/ho-so-nhan-nuoi/${id}/tu-choi?lyDoHuy=${encodeURIComponent(lyDoHuy)}`, {
        method: 'PATCH',
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async cancelAdoption(id, lyDoHuy = '') {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/ho-so-nhan-nuoi/${id}/huy`, {
        method: 'PATCH',
        body: JSON.stringify({ lyDoHuy }),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async cancelMyAdoption(id, lyDoHuy = '') {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/ho-so-nhan-nuoi/${id}/huy-cua-toi`, {
        method: 'PATCH',
        body: JSON.stringify({ lyDoHuy }),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async henLichNhanNuoi(hoSoId, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/${hoSoId}/hen-lich`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async capNhatLichHenNhanNuoi(hoSoId, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/${hoSoId}/hen-lich`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 4. Phiếu bàn giao thú cưng
  async getPhieuBanGiao() {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async taoPhieuBanGiao(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async xacNhanBanGiao(id, duongDanAnhOrPayload = '', ghiChu = '', ngayBanGiaoThucTe = null) {
    try {
      let bodyPayload;
      if (typeof duongDanAnhOrPayload === 'object' && duongDanAnhOrPayload !== null) {
        bodyPayload = duongDanAnhOrPayload;
      } else {
        bodyPayload = {
          duongDanAnh: duongDanAnhOrPayload || null,
          ghiChuBanGiao: ghiChu || null,
          ngayBanGiaoThucTe: ngayBanGiaoThucTe || null,
        };
      }
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao/${id}/xac-nhan`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(bodyPayload),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async cancelHandover(id, lyDoHuy = '') {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/phieu-ban-giao/${id}/huy`, {
        method: 'PATCH',
        body: JSON.stringify({ lyDoHuy }),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 5. Báo cáo theo dõi sau nhận nuôi
  async getBaoCao() {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getReportsByNguoiDung(nguoiDungId) {
    if (!nguoiDungId) return { success: true, data: [] };
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao/nguoi-dung/${nguoiDungId}`, {
        headers: getHeaders()
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      try {
        const allRes = await this.getBaoCao();
        if (allRes.success && Array.isArray(allRes.data)) {
          const filtered = allRes.data.filter(
            (r) => String(r.nguoiNhanNuoiId) === String(nguoiDungId)
          );
          return { success: true, data: filtered };
        }
      } catch (fallbackErr) {
        // ignore
      }
      return { success: false, message: e.message, data: [] };
    }
  },

  async danhGiaBaoCao(id, danhGiaData) {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao/${id}/danh-gia`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(danhGiaData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async xacNhanBaoCao(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao/${id}/xac-nhan`, {
        method: 'PUT',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 6. Quản lý ủng hộ & Quyên góp
  async getDonations() {
    try {
      const token = localStorage.getItem('petup_access_token') || localStorage.getItem('petup_token');
      const url = token ? `${API_BASE_URL}/don-ung-ho/all` : `${API_BASE_URL}/don-ung-ho`;
      const res = await fetch(url, { headers: getHeaders(!!token) });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      try {
        const publicRes = await fetch(`${API_BASE_URL}/don-ung-ho`);
        const json = await publicRes.json();
        return { success: true, data: json.data || [] };
      } catch (err) {
        return { success: false, message: e.message, data: [] };
      }
    }
  },

  async createDonationByManager(donationData) {
    try {
      const res = await fetch(`${API_BASE_URL}/don-ung-ho/quan-ly`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(donationData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ==========================================
  // 🩺 Y TẾ & BÁC SĨ THÚ Y
  // ==========================================
  async getMedicalRecords() {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-y-te`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getMedicalRecordsByPet(thuCungId) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-y-te/thu-cung/${thuCungId}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getVaccinationRecordsByPet(thuCungId) {
    try {
      const res = await fetch(`${API_BASE_URL}/tiem-chung/thu-cung/${thuCungId}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async createVaccinationRecord(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/tiem-chung`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createMedicalRecord(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-y-te`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateMedicalRecord(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-y-te/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ==========================================
  // 🏪 HOẠT ĐỘNG CỬA HÀNG (QUẢN LÝ)
  // ==========================================

  // 1. Sản phẩm
  async getProducts() {
    try {
      const token = localStorage.getItem('petup_token');
      const url = token ? `${API_BASE_URL}/san-pham/all` : `${API_BASE_URL}/san-pham`;
      const res = await fetch(url, { headers: getHeaders(!!token) });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      try {
        const publicRes = await fetch(`${API_BASE_URL}/san-pham`);
        const json = await publicRes.json();
        return { success: true, data: json.data || [] };
      } catch (err) {
        return { success: false, message: e.message, data: [] };
      }
    }
  },

  async getShopProducts(params = {}) {
    try {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== 'ALL') query.set(key, value);
      });
      const res = await fetch(`${API_BASE_URL}/san-pham/filter?${query.toString()}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || { content: [], totalElements: 0, totalPages: 0, page: 0, size: 12 } };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async getProductById(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/san-pham/${id}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async getProductsByCategory(danhMucId) {
    try {
      const res = await fetch(`${API_BASE_URL}/san-pham/danh-muc/${danhMucId}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async createProduct(productData) {
    try {
      const res = await fetch(`${API_BASE_URL}/san-pham`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(productData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateProduct(id, productData) {
    try {
      const res = await fetch(`${API_BASE_URL}/san-pham/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(productData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async adjustProductStock(id, { soLuongTon, giaVon }) {
    try {
      const params = new URLSearchParams();
      if (soLuongTon !== undefined && soLuongTon !== null) params.set('soLuongTon', soLuongTon);
      if (giaVon !== undefined && giaVon !== null) params.set('giaVon', giaVon);
      const res = await fetch(`${API_BASE_URL}/san-pham/${id}/dieu-chinh-kho?${params.toString()}`, {
        method: 'PATCH',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteProduct(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/san-pham/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 2. Danh mục sản phẩm
  async getCategories() {
    try {
      const token = localStorage.getItem('petup_token');
      const url = token ? `${API_BASE_URL}/danh-muc/all` : `${API_BASE_URL}/danh-muc`;
      const res = await fetch(url, { headers: getHeaders(!!token) });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      try {
        const publicRes = await fetch(`${API_BASE_URL}/danh-muc`);
        const json = await publicRes.json();
        return { success: true, data: json.data || [] };
      } catch (err) {
        return { success: false, message: e.message, data: [] };
      }
    }
  },

  async createCategory(catData) {
    try {
      const res = await fetch(`${API_BASE_URL}/danh-muc`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(catData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteCategory(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/danh-muc/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateCategory(id, catData) {
    try {
      const res = await fetch(`${API_BASE_URL}/danh-muc/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(catData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 2.1 Vắc xin & Y tế
  async getVaccines(loai) {
    try {
      const query = loai ? `?loai=${encodeURIComponent(loai)}` : '';
      const res = await fetch(`${API_BASE_URL}/vac-xin${query}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async createVaccine(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/vac-xin`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateVaccine(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/vac-xin/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteVaccine(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/vac-xin/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 3. Nhập kho & Nhà cung cấp
  async getSuppliers(trangThai = null) {
    try {
      const q = trangThai !== null && trangThai !== undefined ? `?trangThai=${trangThai}` : '';
      const res = await fetch(`${API_BASE_URL}/nha-cung-cap${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async createSupplier(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/nha-cung-cap`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateSupplier(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/nha-cung-cap/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async toggleSupplierStatus(id, trangThai = null) {
    try {
      const q = trangThai !== null && trangThai !== undefined ? `?trangThai=${trangThai}` : '';
      const res = await fetch(`${API_BASE_URL}/nha-cung-cap/${id}/trang-thai${q}`, {
        method: 'PATCH',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteSupplier(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/nha-cung-cap/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async getPhieuNhap() {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-nhap`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async taoPhieuNhap(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-nhap`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async capNhatPhieuNhap(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-nhap/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async hoanThanhPhieuNhap(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-nhap/${id}/hoan-thanh`, {
        method: 'PATCH',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async xoaPhieuNhap(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-nhap/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // 4. Đơn hàng của khách
  async getOrders() {
    try {
      const res = await fetch(`${API_BASE_URL}/don-hang`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async updateOrderStatus(id, trangThai, anhMinhChungGiaoHang = null) {
    try {
      const fetchOptions = {
        method: 'PATCH',
        headers: getHeaders(),
      };
      if (anhMinhChungGiaoHang) {
        fetchOptions.body = JSON.stringify({ anhMinhChungGiaoHang });
      }
      const res = await fetch(`${API_BASE_URL}/don-hang/${id}/trang-thai?trangThai=${trangThai}`, fetchOptions);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateOrderDelivery(id, { trangThai, diaChiGiaoHang, ghiChu, anhMinhChungGiaoHang }) {
    try {
      const params = new URLSearchParams();
      if (trangThai) params.set('trangThai', trangThai);
      if (diaChiGiaoHang !== undefined && diaChiGiaoHang !== null) params.set('diaChiGiaoHang', diaChiGiaoHang);
      if (ghiChu !== undefined && ghiChu !== null) params.set('ghiChu', ghiChu);
      const fetchOptions = {
        method: 'PATCH',
        headers: getHeaders(),
      };
      if (anhMinhChungGiaoHang) {
        fetchOptions.body = JSON.stringify({ anhMinhChungGiaoHang });
      }
      const res = await fetch(`${API_BASE_URL}/don-hang/${id}/giao-hang?${params.toString()}`, fetchOptions);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateOrderPayment(id, trangThaiThanhToan) {
    try {
      const res = await fetch(`${API_BASE_URL}/don-hang/${id}/trang-thai-thanh-toan?trangThaiThanhToan=${trangThaiThanhToan}`, {
        method: 'PATCH',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ==========================================
  // 👥 QUẢN TRỊ VIÊN (ADMIN ONLY)
  // ==========================================
  async getUsers() {
    try {
      const res = await fetch(`${API_BASE_URL}/nguoi-dung`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async createUser(userData) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/nguoi-dung`, {
        method: 'POST',
        body: JSON.stringify(userData),
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async updateUser(id, userData) {
    try {
      const res = await fetch(`${API_BASE_URL}/nguoi-dung/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(userData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteUser(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/nguoi-dung/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ==========================================
  // 🌟 KHÁCH HÀNG & CỔNG CÔNG KHAI (PUBLIC PORTAL)
  // ==========================================

  // Khảo sát nhận nuôi
  async getActiveSurveyQuestions() {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat/active`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getSurveyQuestions() {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat`, {
        headers: getHeaders()
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async createSurveyQuestion(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateSurveyQuestion(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async toggleSurveyQuestionStatus(id, trangThai) {
    try {
      const url = trangThai !== undefined
        ? `${API_BASE_URL}/cau-hoi-khao-sat/${id}/trang-thai?trangThai=${trangThai}`
        : `${API_BASE_URL}/cau-hoi-khao-sat/${id}/trang-thai`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: getHeaders()
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async reorderSurveyQuestions(items) {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat/sap-xep`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(items)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteSurveyQuestion(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Gửi hồ sơ đăng ký nhận nuôi
  async submitAdoptionApplication(appData) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(appData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Xem hồ sơ nhận nuôi của tôi
  async getMyAdoptions() {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/cua-toi`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getAdoptionById(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/${id}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  // Xem lịch hẹn & thông tin bàn giao của tôi
  async getMyHandovers() {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao/cua-toi`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getHandoverByHoSo(hoSoId) {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao/ho-so/${hoSoId}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  // Báo cáo sau nhận nuôi của người dùng (theo dõi 1 năm)
  async getMyReports() {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao/cua-toi`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getReportsByHoSo(hoSoId) {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao/ho-so/${hoSoId}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getReportById(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao/${id}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async createPostAdoptionReport(reportData) {
    try {
      const res = await fetch(`${API_BASE_URL}/bao-cao`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(reportData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Tạo đơn quyên góp ủng hộ
  async createDonation(donationData) {
    try {
      const hasSession = Boolean(localStorage.getItem('petup_access_token'));
      const res = await fetch(`${API_BASE_URL}/don-ung-ho`, {
        method: 'POST',
        headers: getHeaders(hasSession),
        body: JSON.stringify(donationData),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Thanh toán quyên góp qua cổng Ngân hàng NCB Sandbox
  async payDonationWithNcb(donUngHoId, ncbPayload) {
    try {
      const hasSession = Boolean(localStorage.getItem('petup_access_token'));
      const res = await fetch(`${API_BASE_URL}/don-ung-ho/${donUngHoId}/thanh-toan-ncb`, {
        method: 'POST',
        headers: getHeaders(hasSession),
        body: JSON.stringify(ncbPayload),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Giỏ hàng
  async getCart() {
    try {
      const res = await fetch(`${API_BASE_URL}/gio-hang`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async addToCart(sanPhamId, soLuong = 1) {
    try {
      const res = await fetch(`${API_BASE_URL}/gio-hang/them`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ sanPhamId, soLuong }),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateCartItem(chiTietId, soLuong) {
    try {
      const res = await fetch(`${API_BASE_URL}/gio-hang/cap-nhat/${chiTietId}?soLuong=${soLuong}`, {
        method: 'PATCH',
        headers: getHeaders(),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async removeCartItem(chiTietId) {
    try {
      const res = await fetch(`${API_BASE_URL}/gio-hang/xoa/${chiTietId}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async clearCart() {
    try {
      const res = await fetch(`${API_BASE_URL}/gio-hang/xoa-tat-ca`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // Đặt hàng
  async createOrder(orderData) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang`, {
        method: 'POST',
        body: JSON.stringify(orderData),
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async createBundleOrder(bundleData) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/mua-kem`, {
        method: 'POST',
        body: JSON.stringify(bundleData),
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async getOrdersByAdoption(hoSoId) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/ho-so-nhan-nuoi/${hoSoId}`, {
        method: 'GET',
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getBankTransferInfo(donHangId) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/${donHangId}/thong-tin-chuyen-khoan`, {
        method: 'GET',
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async confirmBankTransfer(donHangId, payload = {}) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/${donHangId}/xac-nhan-chuyen-khoan`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async payOrderWithNcb(donHangId, ncbPayload) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/${donHangId}/thanh-toan-ncb`, {
        method: 'POST',
        body: JSON.stringify(ncbPayload),
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message, fieldErrors: e.fieldErrors };
    }
  },

  async getMyOrders() {
    try {
      const res = await fetch(`${API_BASE_URL}/don-hang/cua-toi`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getOrderById(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/don-hang/${id}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async cancelMyOrder(id, lyDoHuy = '') {
    try {
      const q = lyDoHuy ? `?lyDoHuy=${encodeURIComponent(lyDoHuy)}` : '';
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/${id}/huy${q}`, {
        method: 'PATCH',
      });
      await handleResponse(res);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async resolveBundledOrderAfterAdoptionCancel(id, payload = {}) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/don-hang/${id}/xu-ly-sau-huy-nhan-nuoi`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  // ----------------------------------------------------
  // Dynamic Options & Enum APIs from Backend
  // ----------------------------------------------------
  async getTuyChon(ten) {
    try {
      const res = await fetch(`${API_BASE_URL}/tuy-chon/${ten}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getAllTuyChon() {
    try {
      const res = await fetch(`${API_BASE_URL}/tuy-chon/tat-ca`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || {} };
    } catch (e) {
      return { success: false, message: e.message, data: {} };
    }
  },

  async getDistinctPetSpecies() {
    try {
      const res = await fetch(`${API_BASE_URL}/thu-cung/loai`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getDistinctProductBrands() {
    try {
      const res = await fetch(`${API_BASE_URL}/san-pham/thuong-hieu`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getDistinctSuppliers() {
    try {
      const res = await fetch(`${API_BASE_URL}/phieu-nhap/nha-cung-cap`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getDistinctSurveyQuestionTypes() {
    try {
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat/loai`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  // ----------------------------------------------------
  // Backend Filter endpoints (Phân trang, lọc, tìm kiếm hoàn toàn tại Backend)
  // ----------------------------------------------------
  async getFilterPets(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/thu-cung/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterAdoptionPosts(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/bai-dang/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterAdoptions(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getMyFilterAdoptions(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/ho-so-nhan-nuoi/cua-toi/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterHandovers(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getMyFilterHandovers(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/phieu-ban-giao/cua-toi/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterReports(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/bao-cao/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getMyFilterReports(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/bao-cao/cua-toi/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterHealthRecords(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/ho-so-y-te/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterProductsAdmin(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/san-pham/admin/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterCategories(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/danh-muc/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 10 } };
    }
  },

  async getFilterImports(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/phieu-nhap/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterOrders(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/don-hang/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getMyFilterOrders(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/don-hang/cua-toi/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 5 } };
    }
  },

  async getFilterDonations(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/don-ung-ho/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 8 } };
    }
  },

  async getFilterSurveyQuestions(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/cau-hoi-khao-sat/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 10 } };
    }
  },

  async getFilterUsers(params = {}) {
    try {
      const q = buildQueryString(params);
      const res = await fetch(`${API_BASE_URL}/nguoi-dung/filter${q}`, { headers: getHeaders() });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 10 } };
    }
  },

  // ==========================================
  // CHAT AI & CHAT REALTIME (SSE + MySQL)
  // ==========================================
  async askAiChat(message, history = []) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/chat/ai`, {
        method: 'POST',
        body: JSON.stringify({ message, history })
      }, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async getMyChatRoom() {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/chat/my-room`, {}, true);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async getAllChatRooms() {
    try {
      const res = await fetch(`${API_BASE_URL}/chat/rooms`, {
        headers: getHeaders(true)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getChatMessages(roomId) {
    try {
      const res = await fetch(`${API_BASE_URL}/chat/rooms/${roomId}/messages`, {
        headers: getHeaders(true)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async sendChatMessage(roomId, noiDung) {
    try {
      const res = await fetch(`${API_BASE_URL}/chat/rooms/${roomId}/messages`, {
        method: 'POST',
        headers: getHeaders(true),
        body: JSON.stringify({ noiDung })
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  async markChatRoomRead(roomId) {
    try {
      const res = await fetch(`${API_BASE_URL}/chat/rooms/${roomId}/read`, {
        method: 'PATCH',
        headers: getHeaders(true)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message, data: null };
    }
  },

  getChatStreamUrl(scope = 'room', roomId = null) {
    const token = localStorage.getItem(TOKEN_KEY) || '';
    if (!token) return null;
    const params = new URLSearchParams({ token, scope });
    if (roomId) params.set('roomId', roomId);
    return `${API_BASE_URL}/chat/stream?${params.toString()}`;
  },

  // Lời nhắn liên hệ (/api/lien-he)
  async submitContactMessage(payload) {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${API_BASE_URL}/lien-he`, {
        method: 'POST',
        headers: getHeaders(Boolean(token)),
        body: JSON.stringify(payload)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async getContactMessages() {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/lien-he`);
      const json = await handleResponse(res);
      return { success: true, data: json.data || [] };
    } catch (e) {
      return { success: false, message: e.message, data: [] };
    }
  },

  async getFilterContactMessages(params = {}) {
    try {
      const query = buildQueryString(params);
      const res = await fetchWithAuth(`${API_BASE_URL}/lien-he/filter${query}`);
      const json = await handleResponse(res);
      return { success: true, data: json.data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async updateContactMessageStatus(id, payload = {}) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/lien-he/${id}/xu-ly`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      const json = await handleResponse(res);
      return { success: true, data: json.data, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  async deleteContactMessage(id) {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/lien-he/${id}`, {
        method: 'DELETE'
      });
      const json = await handleResponse(res);
      return { success: true, message: json.message };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }
};


export const {
  checkBackendHealth,
  login,
  register,
  getProfile,
  getCurrentUser,
  logout,
  getPets,
  getPetsByStatus,
  getAdoptionPets,
  createPet,
  updatePet,
  deletePet,
  getBaiDang,
  createBaiDang,
  updateBaiDang,
  deleteBaiDang,
  getAdoptions,
  getChiTietPhieuKhaoSat,
  approveAdoption,
  rejectAdoption,
  getPhieuBanGiao,
  taoPhieuBanGiao,
  xacNhanBanGiao,
  getBaoCao,
  danhGiaBaoCao,
  getDonations,
  createDonationByManager,
  getMedicalRecords,
  getMedicalRecordsByPet,
  createMedicalRecord,
  updateMedicalRecord,
  getProducts,
  getShopProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getVaccines,
  createVaccine,
  updateVaccine,
  deleteVaccine,
  loginWithGoogle,
  getGoogleAuthConfig,
  forgotPassword,
  resetPassword,
  updateMyProfile,
  changeMyPassword,
  getSuppliers,
  createSupplier,
  updateSupplier,
  toggleSupplierStatus,
  deleteSupplier,
  getPhieuNhap,
  taoPhieuNhap,
  capNhatPhieuNhap,
  hoanThanhPhieuNhap,
  xoaPhieuNhap,
  getOrders,
  updateOrderStatus,
  updateOrderPayment,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getActiveSurveyQuestions,
  getSurveyQuestions,
  createSurveyQuestion,
  updateSurveyQuestion,
  toggleSurveyQuestionStatus,
  reorderSurveyQuestions,
  deleteSurveyQuestion,
  submitAdoptionApplication,
  getMyAdoptions,
  getAdoptionById,
  getMyHandovers,
  getHandoverByHoSo,
  getMyReports,
  getReportsByHoSo,
  getReportById,
  createPostAdoptionReport,
  createDonation,
  payDonationWithNcb,
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  createOrder,
  createBundleOrder,
  getOrdersByAdoption,
  getBankTransferInfo,
  confirmBankTransfer,
  payOrderWithNcb,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getTuyChon,
  getAllTuyChon,
  getDistinctPetSpecies,
  getDistinctProductBrands,
  getDistinctSuppliers,
  getDistinctSurveyQuestionTypes,
  getFilterPets,
  getFilterAdoptionPosts,
  getFilterAdoptions,
  getMyFilterAdoptions,
  getFilterHandovers,
  getMyFilterHandovers,
  getFilterReports,
  getMyFilterReports,
  getFilterHealthRecords,
  getFilterProductsAdmin,
  getFilterCategories,
  getFilterImports,
  getFilterOrders,
  getMyFilterOrders,
  getFilterDonations,
  getFilterSurveyQuestions,
  getFilterUsers,
  submitContactMessage,
  getContactMessages,
  getFilterContactMessages,
  updateContactMessageStatus,
  deleteContactMessage
} = apiClient;

export default apiClient;
