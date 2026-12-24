import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { apiClient } from '../services/dichVuApi';
import { useRealtimeSync } from '../services/dongBoThoiGianThuc';
import { useAuth } from './XacThucContext';

// ==========================================
// PETUP ĐÀ NẴNG - ADMIN REAL DATA CONTEXT
// Kết nối trực tiếp 100% API Backend Spring Boot & MySQL DB
// ==========================================

const AdminDataContext = createContext(null);

export function AdminDataProvider({ children }) {
  // Real State từ Database
  const [pets, setPets] = useState([]);
  const [adoptionPosts, setAdoptionPosts] = useState([]);
  const [adoptionApplications, setAdoptionApplications] = useState([]);
  const [handovers, setHandovers] = useState([]);
  const [postReports, setPostReports] = useState([]);
  const [healthRecords, setHealthRecords] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [imports, setImports] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [vets, setVets] = useState([]);
  const [donations, setDonations] = useState([]);
  const [chatRooms, setChatRooms] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);

  const { currentUser, isStaff } = useAuth();

  // Trạng thái tải dữ liệu
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);

  // ===================================================
  // HÀM TẢI DỮ LIỆU THẬT TỪ SPRING BOOT REST APIS
  // ===================================================
  const fetchBackendData = useCallback(async ({ silent = false } = {}) => {
    if (!currentUser || !isStaff || !apiClient.hasStoredSession()) {
      setIsLoading(false);
      return;
    }

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      // Gọi song song các REST API thật từ Backend theo quyền của tài khoản đang đăng nhập
      const [
        petsRes,
        postsRes,
        adoptionsRes,
        handoversRes,
        reportsRes,
        healthRes,
        productsRes,
        catsRes,
        suppliersRes,
        importsRes,
        ordersRes,
        usersRes,
        donationsRes,
        chatRoomsRes,
        contactsRes
      ] = await Promise.allSettled([
        apiClient.getPets(),
        apiClient.getBaiDang(),
        apiClient.getAdoptions(),
        apiClient.getPhieuBanGiao(),
        apiClient.getBaoCao(),
        apiClient.getMedicalRecords(),
        apiClient.getProducts(),
        apiClient.getCategories(),
        apiClient.getSuppliers(),
        apiClient.getPhieuNhap(),
        apiClient.getOrders(),
        apiClient.getUsers(),
        apiClient.getDonations(),
        apiClient.getAllChatRooms(),
        apiClient.getContactMessages()
      ]);

      // 3. Mapping Dữ liệu Thú Cưng
      if (petsRes.status === 'fulfilled' && petsRes.value.success) {
        const mappedPets = (petsRes.value.data || []).map(p => ({
          id: p.id,
          tenThuCung: p.tenThuCung || 'Chưa đặt tên',
          loai: p.loai || 'Chó',
          gioiTinh: p.gioiTinh || 'Đực',
          nhomTuoi: p.nhomTuoi || 'TRUONG_THANH',
          canNang: Number(p.canNang) || 3.5,
          hinhAnh: p.hinhAnh || '',
          diaChiCuuHo: p.diaChiCuuHo || 'Đà Nẵng',
          diaChiTiepNhan: p.diaChiCuuHo || 'Đà Nẵng',
          nguonTiepNhan: 'TRUNG_TAM_CUU_TRO',
          ngayTiepNhan: p.ngayTiepNhan ? String(p.ngayTiepNhan) : new Date().toISOString().split('T')[0],
          trangThai: p.trangThai || 'CHO_KHAM',
          daKiemTraSucKhoe: p.trangThai === 'DANG_CHO_DANG_BAI' || p.trangThai === 'DANG_CHO_NHAN_NUOI' || p.trangThai === 'DA_DUOC_NHAN_NUOI' || p.trangThai === 'DANG_CHAM_SOC' || p.trangThai === 'SAN_SANG_NHAN_NUOI' || p.trangThai === 'DA_NHAN_NUOI',
          bacSiXacNhan: '',
          ngayKham: '',
          tinhTrangSucKhoe: p.moTa || 'Đang theo dõi sức khỏe',
          moTa: p.moTa || ''
        }));
        setPets(mappedPets);
      } else if (petsRes.status === 'fulfilled') {
        setError(petsRes.value.message || 'Không thể tải danh sách thú cưng.');
      } else {
        setError(petsRes.reason?.message || 'Không thể tải danh sách thú cưng.');
      }

      // 4. Mapping Dữ liệu Bài Đăng Nhận Nuôi
      if (postsRes.status === 'fulfilled' && postsRes.value.success) {
        const mappedPosts = (postsRes.value.data || []).map(b => ({
          id: b.id,
          thuCungId: b.thuCungId,
          tenThuCung: b.tenThuCung,
          loaiThuCung: b.loaiThuCung,
          trangThaiThuCung: b.trangThaiThuCung || '',
          tieuDe: b.tieuDe,
          noiDung: b.noiDung,
          hinhAnh: b.hinhAnh || b.hinhAnhs?.[0] || '',
          hinhAnhThuCung: b.hinhAnhThuCung || b.hinhAnh || b.hinhAnhs?.[0] || '',
          hinhAnhs: b.hinhAnhs || [],
          ngayDang: b.ngayDang || '',
          nguoiDangId: b.nguoiDangId,
          tenNguoiDang: b.tenNguoiDang || 'Đội Cứu Hộ PetUp',
          nguoiDang: b.tenNguoiDang || 'Đội Cứu Hộ PetUp',
          trangThai: b.trangThai ? 'DANG_HIEN_THI' : 'DA_AN'
        }));
        setAdoptionPosts(mappedPosts);
      }

      // 5. Mapping Đơn Đăng Ký Nhận Nuôi
      if (adoptionsRes.status === 'fulfilled' && adoptionsRes.value.success) {
        const mappedAdoptions = (adoptionsRes.value.data || []).map(a => ({
          id: a.id,
          thuCungId: a.thuCungId,
          tenThuCung: a.tenThuCung,
          baiDangId: a.baiDangId,
          tieuDeBaiDang: a.tieuDeBaiDang,
          nguoiDungId: a.nguoiDungId,
          tenNguoiDung: a.tenNguoiDung || 'Người nhận nuôi',
          nguoiNop: a.tenNguoiDung || 'Người nhận nuôi',
          soDienThoaiNguoiDung: a.soDienThoaiNguoiDung || '',
          soDienThoai: a.soDienThoaiNguoiDung || '',
          emailNguoiDung: a.emailNguoiDung || '',
          email: a.emailNguoiDung || '',
          diaChiNguoiDung: a.diaChiNguoiDung || 'Đà Nẵng',
          diaChi: a.diaChiNguoiDung || 'Đà Nẵng',
          loaiThuCung: a.loaiThuCung || '',
          gioiTinhThuCung: a.gioiTinhThuCung || '',
          nhomTuoiThuCung: a.nhomTuoiThuCung || '',
          canNangThuCung: a.canNangThuCung || null,
          hinhAnhThuCung: a.hinhAnhThuCung || '',
          ngayNop: a.ngayGui ? a.ngayGui.substring(0, 10) : new Date().toISOString().split('T')[0],
          ngayGui: a.ngayGui,
          lyDo: a.lyDo || 'Muốn cưu mang bé',
          trangThai: a.trangThai || 'CHO_DUYET',
          lyDoHuy: a.lyDoHuy || '',
          tenNguoiDuyet: a.tenNguoiDuyet,
          nguoiDuyet: a.tenNguoiDuyet,
          phieuBanGiaoId: a.phieuBanGiaoId || null,
          trangThaiBanGiao: a.trangThaiBanGiao || null,
          ngayHen: a.ngayHen || null,
          ghiChuHen: a.ghiChuHen || '',
          ngayBanGiaoThucTe: a.ngayBanGiaoThucTe || null,
          ghiChuBanGiao: a.ghiChuBanGiao || '',
          duongDanAnhBanGiao: a.duongDanAnhBanGiao || ''
        }));
        setAdoptionApplications(mappedAdoptions);
      }

      // 6. Mapping Phiếu Bàn Giao Thú Cưng
      if (handoversRes.status === 'fulfilled' && handoversRes.value.success) {
        const mappedHandovers = (handoversRes.value.data || []).map(h => ({
          id: h.id,
          hoSoNhanNuoiId: h.hoSoNhanNuoiId,
          hoSoId: h.hoSoNhanNuoiId,
          trangThaiHoSo: h.trangThaiHoSo || 'DA_DUYET',
          thuCungId: h.thuCungId,
          tenThuCung: h.tenThuCung,
          loaiThuCung: h.loaiThuCung || '',
          gioiTinhThuCung: h.gioiTinhThuCung || '',
          nhomTuoiThuCung: h.nhomTuoiThuCung || '',
          canNangThuCung: h.canNangThuCung || null,
          hinhAnhThuCung: h.hinhAnhThuCung || '',
          trangThaiThuCung: h.trangThaiThuCung || '',
          tenNguoiNhan: h.tenNguoiNhan || 'Người nhận nuôi',
          nguoiNhan: h.tenNguoiNhan || 'Người nhận nuôi',
          soDienThoaiNguoiNhan: h.soDienThoaiNguoiNhan || '',
          soDienThoai: h.soDienThoaiNguoiNhan || '',
          emailNguoiNhan: h.emailNguoiNhan || '',
          diaChiNguoiNhan: h.diaChiNguoiNhan || 'Đà Nẵng',
          diaChiBanGiao: '48 Cao Thắng, Hải Châu, Đà Nẵng',
          ngayHen: h.ngayHen || null,
          ghiChuHen: h.ghiChuHen || '',
          ngayBanGiao: h.ngayBanGiaoThucTe || h.ngayBanGiao || null,
          ngayBanGiaoThucTe: h.ngayBanGiaoThucTe || h.ngayBanGiao || null,
          tenNguoiBanGiao: h.tenNguoiBanGiao || 'Đội Cứu Trợ',
          nguoiBanGiao: h.tenNguoiBanGiao || 'Đội Cứu Trợ',
          trangThai: h.trangThai || 'CHO_BAN_GIAO',
          duongDanAnh: h.duongDanAnh || '',
          anhBanGiao: h.duongDanAnh || '',
          ghiChu: h.ghiChuBanGiao || h.ghiChu || '',
          ghiChuBanGiao: h.ghiChuBanGiao || h.ghiChu || ''
        }));
        setHandovers(mappedHandovers);
      }

      // 7. Mapping Báo Cáo Theo Dõi Sau Nhận Nuôi
      if (reportsRes.status === 'fulfilled' && reportsRes.value.success) {
        const mappedReports = (reportsRes.value.data || []).map(r => {
          const submittedAt = r.ngayNop || r.ngayBaoCao || null;
          return {
            id: r.id,
            hoSoNhanNuoiId: r.hoSoNhanNuoiId,
            hoSoId: r.hoSoNhanNuoiId,
            lanBaoCao: r.lanBaoCao,
            hanBaoCao: r.hanBaoCao,
            trangThai: r.trangThai,
            thuCungId: r.thuCungId,
            tenThuCung: r.tenThuCung,
            tenNguoiNhanNuoi: r.tenNguoiNhanNuoi || 'Người nhận nuôi',
            nguoiNhanNuoi: r.tenNguoiNhanNuoi || 'Người nhận nuôi',
            ngayNop: submittedAt ? submittedAt.substring(0, 10) : '',
            ngayBaoCao: submittedAt ? submittedAt.substring(0, 10) : '',
            canNang: r.canNang != null ? Number(r.canNang) : null,
            tinhTrangSucKhoe: r.tinhTrangSucKhoe || 'KHOE_MANH',
            ngayThuCungMat: r.ngayThuCungMat || null,
            nguyenNhanMat: r.nguyenNhanMat || '',
            tinhTrangAnUong: r.tinhTrangAnUong || '',
            tinhTrangSinhHoat: r.tinhTrangSinhHoat || '',
            noiDungChamSoc: r.noiDungChamSoc || '',
            hinhAnh: r.hinhAnh || '',
            hinhAnhs: Array.isArray(r.hinhAnhs) ? r.hinhAnhs : (r.hinhAnh ? [r.hinhAnh] : []),
            ghiChu: r.ghiChu || '',
            daXacNhan: Boolean(r.daXacNhan || r.ngayXacNhan),
            daKhoa: Boolean(r.daKhoa),
            ngayXacNhan: r.ngayXacNhan || null,
            tenNguoiXacNhan: r.tenNguoiXacNhan || '',
            daDanhGia: Boolean(r.daDanhGia || (Array.isArray(r.danhGias) && r.danhGias.length > 0)),
            danhGias: r.danhGias || [],
            soSaoDanhGia: r.soSaoDanhGia ?? r.danhGias?.[0]?.soSao ?? null,
            nhanXetTrungTam: r.nhanXetTrungTam ?? r.danhGias?.[0]?.nhanXet ?? ''
          };
        });
        setPostReports(mappedReports);
      }

      // 8. Mapping Hồ Sơ Sức Khỏe & Y Tế
      if (healthRes.status === 'fulfilled' && healthRes.value.success) {
        const mappedHealth = (healthRes.value.data || []).map(m => ({
          id: m.id,
          thuCungId: m.thuCungId,
          tenThuCung: m.tenThuCung,
          bacSiId: m.bacSiId,
          tenBacSi: m.tenBacSi || 'BS. Thú Y PetUp',
          bacSiPhuTrach: m.tenBacSi || 'BS. Thú Y PetUp',
          ngayKiemTra: m.ngayKiemTra ? m.ngayKiemTra.substring(0, 10) : new Date().toISOString().split('T')[0],
          ngayKham: m.ngayKiemTra ? m.ngayKiemTra.substring(0, 10) : new Date().toISOString().split('T')[0],
          canNang: Number(m.canNang) || 0,
          chuanDoan: m.tinhTrangSucKhoe || m.ketLuan || 'Khám tổng quát',
          ketLuan: m.ketLuan || (m.duDieuKienNhanNuoi ? 'DU_DIEU_KIEN' : 'CAN_DIEU_TRI'),
          tinhTrangSucKhoe: m.tinhTrangSucKhoe || 'Bình thường',
          benhLy: m.benhLy || 'Không có',
          phacDoDieuTri: m.ghiChu || 'Theo dõi định kỳ',
          vacXinDaTiem: 'Đã tiêm phòng đầy đủ',
          duDieuKienNhanNuoi: m.duDieuKienNhanNuoi === true,
          ghiChu: m.ghiChu || '',
          duongDanAnh: m.duongDanAnh || '',
          hinhAnh: m.duongDanAnh || ''
        }));
        setHealthRecords(mappedHealth);
      }

      // 9. Mapping Sản Phẩm Cửa Hàng
      if (productsRes.status === 'fulfilled' && productsRes.value.success) {
        const mappedProducts = (productsRes.value.data || []).map(p => {
          const rawImages = (p.duongDanAnh || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
          const giaBan = Number(p.giaBan) || 0;
          const phanTramGiam = Number(p.phanTramGiam) || 0;
          const giaSauGiam = p.giaSauGiam !== undefined && p.giaSauGiam !== null
            ? Number(p.giaSauGiam)
            : Math.max(0, Math.round(giaBan - (giaBan * phanTramGiam) / 100));

          return {
            id: p.id,
            maSanPham: `SP-${String(p.id).replace(/-/g, '').substring(0, 6).toUpperCase()}`,
            tenSanPham: p.tenSanPham,
            danhMucId: p.danhMucId || p.danhMuc?.id,
            tenDanhMuc: p.tenDanhMuc || p.danhMuc?.tenDanhMuc || 'Thức ăn & Dinh dưỡng',
            thuongHieu: p.thuongHieu || '',
            xuatXu: p.xuatXu || '',
            giaBan,
            giaVon: Number(p.giaVon) || 0,
            phanTramGiam,
            giaSauGiam,
            soLuongTon: p.soLuongTon ?? 0,
            donViTinh: p.donViTinh || 'Gói',
            duongDanAnh: p.duongDanAnh || '',
            hinhAnh: rawImages[0] || '',
            hinhAnhs: rawImages,
            moTa: p.moTa || '',
            trangThai: p.trangThai || 'DANG_BAN',
            ngayTao: p.ngayTao,
            ngayCapNhat: p.ngayCapNhat
          };
        });
        setProducts(mappedProducts);
      }

      // 10. Mapping Danh Mục Sản Phẩm
      if (catsRes.status === 'fulfilled' && catsRes.value.success) {
        const mappedCategories = (catsRes.value.data || []).map(c => ({
          id: c.id,
          maDanhMuc: `DM-${String(c.id).replace(/-/g, '').substring(0, 6).toUpperCase()}`,
          tenDanhMuc: c.tenDanhMuc,
          moTa: c.moTa || '',
          trangThai: c.trangThai !== false,
          soLuongSanPham: Number(c.soLuongSanPham) || 0,
          soSanPham: Number(c.soLuongSanPham) || 0
        }));
        setCategories(mappedCategories);
      }

      // 11. Mapping Nhà Cung Cấp (bảng nha_cung_cap)
      if (suppliersRes.status === 'fulfilled' && suppliersRes.value.success) {
        const mappedSuppliers = (suppliersRes.value.data || []).map(s => ({
          id: s.id,
          tenNhaCungCap: s.tenNhaCungCap || '',
          nguoiDaiDien: s.nguoiDaiDien || '',
          soDienThoai: s.soDienThoai || '',
          email: s.email || '',
          diaChi: s.diaChi || '',
          ghiChu: s.ghiChu || '',
          trangThai: s.trangThai !== false,
          soPhieuNhap: Number(s.soPhieuNhap) || 0
        }));
        setSuppliers(mappedSuppliers);
      }

      // 11b. Mapping Phiếu Nhập Kho
      if (importsRes.status === 'fulfilled' && importsRes.value.success) {
        const rawImports = importsRes.value.data || [];
        const mappedImports = rawImports.map(i => ({
          id: i.id,
          maPhieu: `PN-${String(i.id).replace(/-/g, '').substring(0, 6).toUpperCase()}`,
          nhaCungCapId: i.nhaCungCapId || null,
          tenNhaCungCap: i.tenNhaCungCap || i.nhaCungCap || 'Nhà cung cấp',
          nhaCungCap: i.tenNhaCungCap || i.nhaCungCap || 'Nhà cung cấp',
          soDienThoaiNhaCungCap: i.soDienThoaiNhaCungCap || '',
          nguoiNhap: i.tenNhanVien || 'Nhân viên quản lý kho',
          ngayNhap: i.ngayNhap ? i.ngayNhap.substring(0, 10) : new Date().toISOString().split('T')[0],
          tongTien: Number(i.tongTien) || 0,
          trangThai: i.trangThai || 'DA_HOAN_THANH',
          ghiChu: i.ghiChu || '',
          chiTiet: (i.chiTietPhieuNhaps || []).map(c => ({
            id: c.id,
            sanPhamId: c.sanPhamId,
            tenSanPham: c.tenSanPham,
            soLuong: Number(c.soLuong) || 0,
            donGiaNhap: Number(c.donGiaNhap) || 0,
            donGia: Number(c.donGiaNhap) || 0,
            thanhTien: Number(c.thanhTien) || (Number(c.soLuong || 0) * Number(c.donGiaNhap || 0))
          }))
        }));
        setImports(mappedImports);
      }

      // 12. Mapping Đơn Hàng Khách Hàng
      if (ordersRes.status === 'fulfilled' && ordersRes.value.success) {
        const mappedOrders = (ordersRes.value.data || []).map(o => {
          const items = (o.chiTietDonHangs || []).map(ct => ({
            id: ct.id,
            sanPhamId: ct.sanPhamId,
            tenSanPham: ct.tenSanPham || 'Sản phẩm',
            donViTinh: ct.donViTinh || 'Gói',
            duongDanAnh: (ct.duongDanAnh || '').split(',')[0]?.trim() || '',
            soLuong: Number(ct.soLuong) || 0,
            donGia: Number(ct.donGia) || 0,
            thanhTien: Number(ct.thanhTien) || (Number(ct.soLuong || 0) * Number(ct.donGia || 0))
          }));
          const totalQty = o.tongSoSanPham !== undefined && o.tongSoSanPham !== null
            ? Number(o.tongSoSanPham)
            : items.reduce((s, it) => s + it.soLuong, 0);

          return {
            id: o.id,
            maDonHang: o.maDonHang || `DH-${String(o.id).replace(/-/g, '').substring(0, 6).toUpperCase()}`,
            nguoiDungId: o.nguoiDungId,
            tenNguoiDung: o.tenNguoiDat || o.tenNguoiDung || o.tenNguoiNhan || 'Khách hàng PetUp',
            khachHang: o.tenNguoiDat || o.tenNguoiDung || o.tenNguoiNhan || 'Khách hàng PetUp',
            soDienThoaiNguoiDung: o.sdtNguoiDat || o.soDienThoaiNguoiDung || o.soDienThoai || '',
            soDienThoai: o.sdtNguoiDat || o.soDienThoaiNguoiDung || o.soDienThoai || '',
            emailNguoiDung: o.emailNguoiDat || o.emailNguoiDung || '',
            email: o.emailNguoiDat || o.emailNguoiDung || '',
            diaChiGiaoHang: o.diaChiGiaoHang || 'Đà Nẵng',
            diaChiGiao: o.diaChiGiaoHang || 'Đà Nẵng',
            ngayDat: o.ngayDat ? o.ngayDat.substring(0, 10) : new Date().toISOString().split('T')[0],
            ngayDatIso: o.ngayDat || null,
            tongSoSanPham: o.tongSoLuongSanPham ?? totalQty,
            tongTien: Number(o.tongTien) || 0,
            trangThai: o.trangThai || 'CHO_XAC_NHAN',
            trangThaiThanhToan: o.trangThaiThanhToan || 'CHUA_THANH_TOAN',
            phuongThucThanhToan: o.phuongThucThanhToan || 'TIEN_MAT',
            phuongThucNhan: o.phuongThucNhan || 'GIAO_HANG_TAN_NOI',
            hinhThucNhan: o.phuongThucNhan || 'GIAO_HANG_TAN_NOI',
            hoSoNhanNuoiId: o.hoSoNhanNuoiId || null,
            tenThuCungNhanNuoi: o.tenThuCungNhanNuoi || null,
            ghiChu: o.ghiChu || '',
            chiTietDonHangs: items,
            sanPham: items
          };
        });
        setOrders(mappedOrders);
      }

      // 13. Mapping Tài Khoản Người Dùng, Nhân Viên, Bác Sĩ Thú Y
      if (usersRes.status === 'fulfilled' && usersRes.value.success) {
        const allUsers = (usersRes.value.data || []).map(u => ({
          id: u.id,
          tenDangNhap: u.tenDangNhap,
          hoTen: u.hoTen || u.tenDangNhap,
          email: u.email || '',
          soDienThoai: u.soDienThoai || '',
          diaChi: u.diaChi || 'Đà Nẵng',
          gioiTinh: u.gioiTinh || 'Nam',
          vaiTro: u.vaiTro,
          trangThai: u.trangThai !== false,
          ngayDangKy: u.ngayTao ? u.ngayTao.substring(0, 10) : new Date().toISOString().split('T')[0],
          soChungChi: 'CCH-TY-ĐN-' + String(u.id).substring(0, 4).toUpperCase(),
          chuyenKhoa: 'Thú y đa khoa & Phẫu thuật cứu trợ',
          phongKham: 'Phòng Y Tế PetUp (48 Cao Thắng, Hải Châu, Đà Nẵng)',
          caTruc: 'Thứ 2 - Thứ 6 (8h - 17h)',
          boPhan: u.vaiTro === 'NHAN_VIEN_CUU_TRO' ? 'Đội Cứu Trợ Hiện Trường' :
            u.vaiTro === 'NHAN_VIEN_CUA_HANG' ? 'Bộ Phận Bán Hàng & Kho' :
              u.vaiTro === 'BAC_SI_THU_Y' ? 'Phòng Khám Y Tế' : 'Ban Quản Trị'
        }));

        setUsers(allUsers.filter(u => u.vaiTro === 'KHACH_HANG' || !u.vaiTro));
        setStaff(allUsers.filter(u => ['NHAN_VIEN_CUU_TRO', 'NHAN_VIEN_CUA_HANG', 'QUAN_LY', 'ADMIN'].includes(u.vaiTro)));
        setVets(allUsers.filter(u => u.vaiTro === 'BAC_SI_THU_Y'));
      }

      // 14. Mapping Đơn Ủng Hộ & Quyên Góp
      if (donationsRes.status === 'fulfilled' && donationsRes.value.success) {
        const mappedDonations = (donationsRes.value.data || []).map(d => ({
          id: d.id,
          nguoiUngHo: d.hoTen || 'Người hảo tâm',
          soDienThoai: d.soDienThoai || '',
          email: '',
          soTien: Number(d.soTien) || 0,
          loaiHinh: d.loaiUngHo || 'TIEN',
          ngayUngHo: d.ngayUngHo ? d.ngayUngHo.replace('T', ' ').substring(0, 16) : new Date().toLocaleDateString('vi-VN'),
          maGiaoDich: d.phuongThuc || 'CHUYEN_KHOAN',
          loiNhan: d.noiDungUngHo || '',
          ghiChu: d.ghiChu || '',
          tenNguoiXacNhan: d.tenNguoiXacNhan || ''
        }));
        setDonations(mappedDonations);
      }

      // 15. Mapping Phòng Chat trực tuyến (để đếm số tin nhắn chưa đọc trên sidebar)
      if (chatRoomsRes.status === 'fulfilled' && chatRoomsRes.value.success) {
        setChatRooms(Array.isArray(chatRoomsRes.value.data) ? chatRoomsRes.value.data : []);
      }

      // 16. Mapping Lời nhắn liên hệ (để đếm số lời nhắn chưa xử lý trên sidebar)
      if (contactsRes.status === 'fulfilled' && contactsRes.value.success) {
        setContactMessages(Array.isArray(contactsRes.value.data) ? contactsRes.value.data : []);
      }

      setLastUpdated(new Date());
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu từ Backend:', err);
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [currentUser?.id, isStaff]);

  // Chỉ tải dữ liệu quản trị khi đã đăng nhập bằng tài khoản nhân viên/quản trị hợp lệ
  useEffect(() => {
    if (currentUser && isStaff) {
      fetchBackendData({ silent: false });
    } else {
      setPets([]);
      setAdoptionPosts([]);
      setAdoptionApplications([]);
      setHandovers([]);
      setPostReports([]);
      setHealthRecords([]);
      setProducts([]);
      setCategories([]);
      setSuppliers([]);
      setImports([]);
      setOrders([]);
      setUsers([]);
      setStaff([]);
      setVets([]);
      setDonations([]);
      setIsLoading(false);
    }
  }, [currentUser?.id, isStaff, fetchBackendData]);

  // Đồng bộ dữ liệu quản trị thời gian thực khi có thao tác từ người dùng hoặc nhân viên khác
  useRealtimeSync(
    ['*'],
    () => {
      fetchBackendData({ silent: true });
    },
    { enabled: Boolean(currentUser && isStaff), debounceMs: 320 }
  );

  // ===================================================
  // CÁC THAO TÁC CẬP NHẬT TRỰC TIẾP LÊN BACKEND SPRING BOOT
  // ===================================================

  // 1. Thú Cưng
  const addPet = async (petData) => {
    const res = await apiClient.createPet({
      tenThuCung: petData.tenThuCung,
      loai: petData.loai,
      gioiTinh: petData.gioiTinh,
      nhomTuoi: petData.nhomTuoi,
      canNang: petData.canNang !== undefined && petData.canNang !== '' ? Number(petData.canNang) : undefined,
      moTa: petData.moTa,
      hinhAnh: petData.hinhAnh,
      diaChiCuuHo: petData.diaChiCuuHo ?? petData.diaChiTiepNhan,
      nguonTiepNhan: 'TRUNG_TAM_CUU_TRO',
      ngayTiepNhan: petData.ngayTiepNhan || new Date().toISOString().split('T')[0]
    });
    if (res.success) {
      await fetchBackendData();
    }
    return res;
  };

  const updatePet = async (id, petData) => {
    const res = await apiClient.updatePet(id, {
      tenThuCung: petData.tenThuCung,
      loai: petData.loai,
      gioiTinh: petData.gioiTinh,
      nhomTuoi: petData.nhomTuoi,
      canNang: petData.canNang !== undefined && petData.canNang !== '' ? Number(petData.canNang) : undefined,
      moTa: petData.moTa,
      hinhAnh: petData.hinhAnh,
      diaChiCuuHo: petData.diaChiCuuHo ?? petData.diaChiTiepNhan,
      nguonTiepNhan: 'TRUNG_TAM_CUU_TRO',
      trangThai: petData.trangThai
    });
    if (res.success) {
      await fetchBackendData();
    }
    return res;
  };

  const deletePet = async (id) => {
    const res = await apiClient.deletePet(id);
    if (res.success) {
      await fetchBackendData();
    }
    return res;
  };

  // 2. Bài Đăng Nhận Nuôi
  const addAdoptionPost = async (postData) => {
    const hinhAnhs = Array.isArray(postData.hinhAnhs) && postData.hinhAnhs.length > 0
      ? postData.hinhAnhs
      : (postData.hinhAnh ? [postData.hinhAnh] : []);
    const res = await apiClient.createBaiDang({
      thuCungId: postData.thuCungId,
      tieuDe: postData.tieuDe,
      noiDung: postData.noiDung,
      hinhAnhs: hinhAnhs,
      trangThai: typeof postData.trangThai === 'boolean'
        ? postData.trangThai
        : postData.trangThai !== 'DA_AN'
    });
    if (res?.success !== false) {
      await fetchBackendData();
    }
    return res;
  };

  const updateAdoptionPost = async (id, postData) => {
    const hinhAnhs = Array.isArray(postData.hinhAnhs)
      ? postData.hinhAnhs.filter(Boolean)
      : (postData.hinhAnh ? [postData.hinhAnh] : []);
    // Không gửi thuCungId khi sửa bài đăng để đảm bảo không thay đổi liên kết thú cưng
    const payload = {
      tieuDe: postData.tieuDe,
      noiDung: postData.noiDung,
      hinhAnhs: hinhAnhs
    };
    if (postData.trangThai !== undefined && postData.trangThai !== null) {
      payload.trangThai = typeof postData.trangThai === 'boolean'
        ? postData.trangThai
        : postData.trangThai !== 'DA_AN';
    }
    const res = await apiClient.updateBaiDang(id, payload);
    if (res?.success !== false) {
      await fetchBackendData();
    }
    return res;
  };

  const deleteAdoptionPost = async (id) => {
    const res = await apiClient.deleteBaiDang(id);
    await fetchBackendData();
    return res;
  };

  // 3. Đơn Đăng Ký Nhận Nuôi
  const updateAdoptionStatus = async (id, status, note = '') => {
    let res;
    if (status === 'DA_DUYET') {
      res = await apiClient.approveAdoption(id, note);
    } else if (status === 'TU_CHOI') {
      res = await apiClient.rejectAdoption(id, note);
    } else if (status === 'DA_HUY') {
      res = await apiClient.cancelAdoption(id, note);
    } else {
      res = await fetch(`/api/ho-so-nhan-nuoi/${id}/trang-thai?trangThai=${status}&lyDoHuy=${encodeURIComponent(note)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('petup_token')}`
        }
      });
    }
    await fetchBackendData({ silent: true });
    return res;
  };

  const cancelAdoption = async (id, reason = '') => {
    const res = await apiClient.cancelAdoption(id, reason);
    if (res?.success) {
      await fetchBackendData({ silent: true });
    }
    return res;
  };

  // 4. Hẹn lịch & Phiếu Bàn Giao
  const scheduleAppointment = async (hoSoId, { ngayHen, ghiChuHen }) => {
    const res = await apiClient.henLichNhanNuoi(hoSoId, {
      hoSoNhanNuoiId: hoSoId,
      ngayHen,
      ghiChuHen
    });
    if (res.success) {
      await fetchBackendData();
    }
    return res;
  };

  const addHandover = async (handoverData) => {
    const hoSoNhanNuoiId = handoverData.hoSoNhanNuoiId ?? handoverData.hoSoId;
    const res = await apiClient.taoPhieuBanGiao({
      hoSoNhanNuoiId,
      ngayHen: handoverData.ngayHen || new Date().toISOString(),
      ghiChuHen: handoverData.ghiChuHen ?? handoverData.ghiChu,
      ghiChu: handoverData.ghiChu,
      duongDanAnh: handoverData.duongDanAnh ?? handoverData.anhBanGiao
    });
    await fetchBackendData();
    return res;
  };

  const completeHandover = async (id, photoOrPayload = '', note = '', ngayBanGiaoThucTe = null) => {
    const res = await apiClient.xacNhanBanGiao(id, photoOrPayload, note, ngayBanGiaoThucTe);
    if (res.success) {
      await fetchBackendData({ silent: true });
    }
    return res;
  };

  const cancelHandover = async (id, reason = '') => {
    const res = await apiClient.cancelHandover(id, reason);
    if (res?.success) {
      await fetchBackendData({ silent: true });
    }
    return res;
  };

  // 5. Báo Cáo Sau Nhận Nuôi
  const evaluateReport = async (id, stars, comment) => {
    const res = await apiClient.danhGiaBaoCao(id, {
      soSao: stars,
      nhanXet: comment
    });
    await fetchBackendData();
    return res;
  };

  // 6. Hồ Sơ Y Tế
  const addHealthRecord = async (recordData) => {
    const ketLuan = recordData.ketLuan || (recordData.duDieuKienNhanNuoi ? 'DU_DIEU_KIEN' : 'CAN_DIEU_TRI');
    const isDeceased = ketLuan === 'DA_MAT';
    const hinhAnhs = Array.isArray(recordData.hinhAnhs)
      ? recordData.hinhAnhs.filter((url) => typeof url === 'string' && url.trim())
      : [];
    const joinedImages = hinhAnhs.length > 0
      ? hinhAnhs.join(',')
      : (recordData.duongDanAnh || recordData.hinhAnh || '');
    const res = await apiClient.createMedicalRecord({
      thuCungId: recordData.thuCungId,
      canNang: Number(recordData.canNang) || 3.0,
      tinhTrangSucKhoe: recordData.tinhTrangSucKhoe || recordData.chuanDoan || 'Khỏe mạnh',
      benhLy: recordData.benhLy || (isDeceased ? '' : 'Không có'),
      ketLuan,
      duDieuKienNhanNuoi: !isDeceased && (ketLuan === 'DU_DIEU_KIEN' || recordData.duDieuKienNhanNuoi === true),
      duongDanAnh: joinedImages,
      hinhAnhs,
      ghiChu: recordData.ghiChu || recordData.phacDoDieuTri || recordData.dieuTri || ''
    });
    await fetchBackendData();
    return res;
  };

  // 7. Sản Phẩm
  const addProduct = async (prod) => {
    const joinedImages = Array.isArray(prod.hinhAnhs) && prod.hinhAnhs.length > 0
      ? prod.hinhAnhs.filter(Boolean).join(',')
      : (prod.duongDanAnh || prod.hinhAnh || '');

    const res = await apiClient.createProduct({
      danhMucId: prod.danhMucId,
      tenSanPham: prod.tenSanPham,
      moTa: prod.moTa,
      thuongHieu: prod.thuongHieu || '',
      xuatXu: prod.xuatXu || '',
      giaVon: Number(prod.giaVon) || 0,
      giaBan: Number(prod.giaBan) || 0,
      phanTramGiam: Number(prod.phanTramGiam) || 0,
      soLuongTon: Number(prod.soLuongTon) || 0,
      donViTinh: prod.donViTinh || 'Gói',
      trangThai: prod.trangThai || 'DANG_BAN',
      duongDanAnh: joinedImages
    });
    await fetchBackendData();
    return res;
  };

  const updateProduct = async (id, prod) => {
    const joinedImages = Array.isArray(prod.hinhAnhs)
      ? prod.hinhAnhs.filter(Boolean).join(',')
      : (prod.duongDanAnh ?? prod.hinhAnh ?? '');

    const res = await apiClient.updateProduct(id, {
      danhMucId: prod.danhMucId,
      tenSanPham: prod.tenSanPham,
      moTa: prod.moTa,
      thuongHieu: prod.thuongHieu,
      xuatXu: prod.xuatXu,
      giaBan: Number(prod.giaBan) || 0,
      phanTramGiam: Number(prod.phanTramGiam) || 0,
      donViTinh: prod.donViTinh || 'Gói',
      trangThai: prod.trangThai || 'DANG_BAN',
      duongDanAnh: joinedImages
    });
    await fetchBackendData();
    return res;
  };

  const adjustProductStock = async (id, { soLuongTon, giaVon }) => {
    const res = await apiClient.adjustProductStock(id, { soLuongTon, giaVon });
    await fetchBackendData();
    return res;
  };

  const deleteProduct = async (id) => {
    const res = await apiClient.deleteProduct(id);
    await fetchBackendData();
    return res;
  };

  // 8. Danh Mục Sản Phẩm
  const addCategory = async (cat) => {
    const res = await apiClient.createCategory({
      tenDanhMuc: cat.tenDanhMuc,
      moTa: cat.moTa,
      trangThai: cat.trangThai !== false
    });
    await fetchBackendData();
    return res;
  };

  const updateCategory = async (id, cat) => {
    const res = await apiClient.updateCategory(id, {
      tenDanhMuc: cat.tenDanhMuc,
      moTa: cat.moTa,
      trangThai: cat.trangThai !== false
    });
    await fetchBackendData();
    return res;
  };

  const deleteCategory = async (id) => {
    const res = await apiClient.deleteCategory(id);
    await fetchBackendData();
    return res;
  };

  // 9. Nhà Cung Cấp
  const addSupplier = async (sup) => {
    const res = await apiClient.createSupplier({
      tenNhaCungCap: sup.tenNhaCungCap,
      nguoiDaiDien: sup.nguoiDaiDien || null,
      soDienThoai: sup.soDienThoai || null,
      email: sup.email || null,
      diaChi: sup.diaChi || null,
      ghiChu: sup.ghiChu || null,
      trangThai: sup.trangThai !== false
    });
    if (res?.success) {
      await fetchBackendData();
    }
    return res;
  };

  const updateSupplier = async (id, sup) => {
    const res = await apiClient.updateSupplier(id, {
      tenNhaCungCap: sup.tenNhaCungCap,
      nguoiDaiDien: sup.nguoiDaiDien || null,
      soDienThoai: sup.soDienThoai || null,
      email: sup.email || null,
      diaChi: sup.diaChi || null,
      ghiChu: sup.ghiChu || null,
      trangThai: sup.trangThai !== false
    });
    if (res?.success) {
      await fetchBackendData();
    }
    return res;
  };

  const toggleSupplierStatus = async (id, trangThai = null) => {
    const res = await apiClient.toggleSupplierStatus(id, trangThai);
    if (res?.success) {
      await fetchBackendData();
    }
    return res;
  };

  const deleteSupplier = async (id) => {
    const res = await apiClient.deleteSupplier(id);
    if (res?.success) {
      await fetchBackendData();
    }
    return res;
  };

  // 10. Nhập Kho
  const addImport = async (imp) => {
    const chiTiet = (imp.chiTiet || []).map(item => ({
      sanPhamId: item.isNewProduct ? null : item.sanPhamId,
      danhMucId: item.isNewProduct ? item.danhMucId : undefined,
      tenSanPham: item.isNewProduct ? item.tenSanPham : undefined,
      giaBan: item.isNewProduct ? Number(item.giaBan) : undefined,
      donViTinh: item.isNewProduct ? (item.donViTinh || 'Gói') : undefined,
      moTa: item.isNewProduct ? item.moTa : undefined,
      duongDanAnh: item.isNewProduct ? item.duongDanAnh : undefined,
      soLuong: Number(item.soLuong) || 1,
      donGiaNhap: Number(item.donGiaNhap ?? item.donGia)
    }));

    const res = await apiClient.taoPhieuNhap({
      nhaCungCapId: imp.nhaCungCapId || null,
      nhaCungCap: imp.nhaCungCap || null,
      ghiChu: imp.ghiChu,
      trangThai: imp.trangThai || 'DA_HOAN_THANH',
      chiTietPhieuNhaps: chiTiet
    });
    await fetchBackendData();
    return res;
  };

  const updateImport = async (id, imp) => {
    const chiTiet = (imp.chiTiet || []).map(item => ({
      sanPhamId: item.isNewProduct ? null : item.sanPhamId,
      danhMucId: item.isNewProduct ? item.danhMucId : undefined,
      tenSanPham: item.isNewProduct ? item.tenSanPham : undefined,
      giaBan: item.isNewProduct ? Number(item.giaBan) : undefined,
      donViTinh: item.isNewProduct ? (item.donViTinh || 'Gói') : undefined,
      moTa: item.isNewProduct ? item.moTa : undefined,
      duongDanAnh: item.isNewProduct ? item.duongDanAnh : undefined,
      soLuong: Number(item.soLuong) || 1,
      donGiaNhap: Number(item.donGiaNhap ?? item.donGia)
    }));

    const res = await apiClient.capNhatPhieuNhap(id, {
      nhaCungCapId: imp.nhaCungCapId || null,
      nhaCungCap: imp.nhaCungCap || null,
      ghiChu: imp.ghiChu,
      trangThai: imp.trangThai || 'BAN_NHAP',
      chiTietPhieuNhaps: chiTiet
    });
    await fetchBackendData();
    return res;
  };

  const completeImport = async (id) => {
    const res = await apiClient.hoanThanhPhieuNhap(id);
    await fetchBackendData();
    return res;
  };

  const deleteImport = async (id) => {
    const res = await apiClient.xoaPhieuNhap(id);
    await fetchBackendData();
    return res;
  };

  // 11. Đơn Hàng
  const updateOrderStatus = async (id, status, anhMinhChungGiaoHang = null) => {
    const res = await apiClient.updateOrderStatus(id, status, anhMinhChungGiaoHang);
    await fetchBackendData();
    return res;
  };

  const updateOrderDelivery = async (id, deliveryData) => {
    const res = await apiClient.updateOrderDelivery(id, deliveryData);
    await fetchBackendData();
    return res;
  };

  const updateOrderPayment = async (id, paymentStatus) => {
    const res = await apiClient.updateOrderPayment(id, paymentStatus);
    await fetchBackendData();
    return res;
  };

  // 12. Tài Khoản Người Dùng
  const toggleUserStatus = async (id) => {
    const targetUser = users.find(u => u.id === id);
    if (targetUser) {
      await apiClient.updateUser(id, { trangThai: !targetUser.trangThai });
      await fetchBackendData();
    }
  };

  const deleteUser = async (id) => {
    const res = await apiClient.deleteUser(id);
    await fetchBackendData();
    return res;
  };

  // 13. Nhân Viên & Bác Sĩ Thú Y
  const addStaff = async (s) => {
    const res = await apiClient.createUser({
      tenDangNhap: s.tenDangNhap,
      matKhau: '123456',
      hoTen: s.hoTen,
      email: s.email,
      soDienThoai: s.soDienThoai,
      vaiTro: s.vaiTro || 'NHAN_VIEN_CUU_TRO'
    });
    await fetchBackendData();
    return res;
  };

  const deleteStaff = async (id) => {
    const res = await apiClient.deleteUser(id);
    await fetchBackendData();
    return res;
  };

  const addVet = async (v) => {
    const res = await apiClient.createUser({
      tenDangNhap: v.tenDangNhap,
      matKhau: '123456',
      hoTen: v.hoTen,
      email: v.email,
      soDienThoai: v.soDienThoai,
      vaiTro: 'BAC_SI_THU_Y'
    });
    await fetchBackendData();
    return res;
  };

  const deleteVet = async (id) => {
    const res = await apiClient.deleteUser(id);
    await fetchBackendData();
    return res;
  };

  // 14. Đơn Quyên Góp & Ủng Hộ
  const addDonation = async (donationData) => {
    const res = await apiClient.createDonationByManager(donationData);
    if (res?.success) {
      await fetchBackendData();
    }
    return res;
  };

  // Xác nhận báo cáo sau nhận nuôi
  const confirmReport = async (id) => {
    const res = await apiClient.xacNhanBaoCao(id);
    await fetchBackendData();
    return res;
  };

  // Tự động đồng bộ badge thông báo định kỳ mỗi 30 giây khi nhân viên đang mở cổng quản trị
  useEffect(() => {
    if (!currentUser || !isStaff || !apiClient.hasStoredSession()) return undefined;
    const timer = setInterval(() => {
      fetchBackendData();
    }, 30000);
    return () => clearInterval(timer);
  }, [currentUser, isStaff, fetchBackendData]);

  // Tổng hợp số lượng thông báo / yêu cầu chờ xử lý cho các mục trên Sidebar Admin
  const sidebarBadges = useMemo(() => {
    const petsHealthQueue = pets.filter((p) => p.trangThai === 'CHO_KHAM' || p.trangThai === 'CHO_KHAM_LAI' || p.trangThai === 'DANG_DIEU_TRI').length;
    const petsWaitingPost = pets.filter((p) => p.trangThai === 'DANG_CHO_DANG_BAI').length;
    const petsReadyWithHiddenPost = pets.filter((p) => {
      if (p.trangThai !== 'DANG_CHO_NHAN_NUOI') return false;
      const petPosts = adoptionPosts.filter((item) => String(item.thuCungId) === String(p.id));
      if (petPosts.length === 0) return false;
      const hasVisiblePost = petPosts.some((item) => !(item.trangThai === false || item.trangThai === 'DA_AN'));
      return !hasVisiblePost;
    }).length;
    const petsAttentionCount = petsWaitingPost + petsReadyWithHiddenPost;
    const pendingAdoptions = adoptionApplications.filter((a) => a.trangThai === 'CHO_DUYET').length;

    const pendingReportEvaluations = postReports.filter((r) => {
      const isSubmitted = Boolean(r.ngayNop || r.ngayBaoCao) || r.trangThai === 'DA_NOP';
      const isEvaluated = Boolean(
        r.daDanhGia ||
        (Array.isArray(r.danhGias) && r.danhGias.length > 0) ||
        r.soSaoDanhGia != null
      );
      return isSubmitted && !isEvaluated;
    }).length;

    const outOfStockProducts = products.filter(
      (p) => p.trangThai !== 'NGUNG_BAN' && Number(p.soLuongTon ?? 0) <= 0
    ).length;
    const lowStockProducts = products.filter(
      (p) => p.trangThai !== 'NGUNG_BAN' && Number(p.soLuongTon ?? 0) <= 5
    ).length;
    const draftImports = imports.filter((i) => i.trangThai === 'BAN_NHAP').length;
    const pendingOrders = orders.filter((o) => o.trangThai === 'CHO_XAC_NHAN').length;
    const pendingDeliveries = orders.filter(
      (o) =>
        o.phuongThucNhan !== 'NHAN_TAI_TRUNG_TAM' &&
        (o.trangThai === 'CHO_GIAO' || o.trangThai === 'DANG_GIAO')
    ).length;
    const unreadChatMessages = chatRooms.reduce(
      (sum, room) => sum + (Number(room.chuaDocNhanVien) || 0),
      0
    );
    const pendingContacts = contactMessages.filter((c) => c.trangThai === 'CHUA_XU_LY').length;

    const isVetUser = currentUser?.vaiTro === 'BAC_SI_THU_Y';

    return {
      '/admin/pets': isVetUser
        ? {
          count: petsHealthQueue,
          title: `${petsHealthQueue} thú cưng chờ khám / đang điều trị`
        }
        : {
          count: petsAttentionCount,
          title: `${petsWaitingPost} thú cưng chờ đăng bài, ${petsReadyWithHiddenPost} thú cưng chờ nhận nuôi có bài đăng đang ẩn`
        },
      '/admin/adoptions': {
        count: pendingAdoptions,
        title: `${pendingAdoptions} đơn đăng ký nhận nuôi chờ duyệt`
      },
      '/admin/post-adoption-reports': {
        count: pendingReportEvaluations,
        title: `${pendingReportEvaluations} báo cáo cần đánh giá`
      },
      '/admin/products': {
        count: outOfStockProducts,
        title: `${outOfStockProducts} sản phẩm đã hết hàng`
      },
      '/admin/warehouse': {
        count: lowStockProducts,
        title: `${lowStockProducts} sản phẩm sắp hết / hết tồn kho`
      },
      '/admin/inventory-imports': {
        count: draftImports,
        title: `${draftImports} phiếu nhập kho đang ở bản nháp`
      },
      '/admin/orders': {
        count: pendingOrders,
        title: `${pendingOrders} đơn hàng chờ xác nhận`
      },
      '/admin/deliveries': {
        count: pendingDeliveries,
        title: `${pendingDeliveries} đơn giao hàng chờ giao / đang giao`
      },
      '/admin/chat': {
        count: unreadChatMessages,
        title: `${unreadChatMessages} tin nhắn khách hàng chưa đọc`
      },
      '/admin/contacts': {
        count: pendingContacts,
        title: `${pendingContacts} lời nhắn liên hệ chưa xử lý`
      }
    };
  }, [currentUser?.vaiTro, pets, adoptionPosts, adoptionApplications, postReports, donations, products, imports, orders, chatRooms, contactMessages]);

  // Làm mới toàn bộ dữ liệu từ Database
  const resetToDefault = async () => {
    await fetchBackendData();
  };

  return (
    <AdminDataContext.Provider value={{
      currentRole: currentUser?.vaiTro || null,
      isLoading,
      lastUpdated,
      error,
      refreshData: fetchBackendData,
      sidebarBadges,
      // Data
      pets,
      adoptionPosts,
      adoptionApplications,
      handovers,
      postReports,
      healthRecords,
      products,
      categories,
      suppliers,
      imports,
      orders,
      users,
      staff,
      vets,
      donations,
      chatRooms,
      contactMessages,
      // Methods
      addPet, updatePet, deletePet,
      addAdoptionPost, updateAdoptionPost, deleteAdoptionPost,
      updateAdoptionStatus, cancelAdoption,
      scheduleAppointment, addHandover, completeHandover, cancelHandover,
      evaluateReport, confirmReport,
      addHealthRecord,
      addProduct, updateProduct, adjustProductStock, deleteProduct,
      addCategory, updateCategory, deleteCategory,
      addSupplier, updateSupplier, toggleSupplierStatus, deleteSupplier,
      addImport, updateImport, completeImport, deleteImport,
      updateOrderStatus, updateOrderDelivery, updateOrderPayment,
      toggleUserStatus, deleteUser,
      addStaff, deleteStaff,
      addVet, deleteVet,
      addDonation,
      resetToDefault
    }}>
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData must be used within AdminDataProvider');
  return ctx;
}
