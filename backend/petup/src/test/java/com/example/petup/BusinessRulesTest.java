package com.example.petup;

import com.example.petup.dtos.request.BaiDangNhanNuoiRequest;
import com.example.petup.dtos.request.BaoCaoRequest;
import com.example.petup.dtos.request.DonUngHoRequest;
import com.example.petup.dtos.request.HoSoNhanNuoiRequest;
import com.example.petup.entities.*;
import com.example.petup.enums.*;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.repositories.*;
import com.example.petup.services.impl.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BusinessRulesTest {

    // === Mocks for BaiDangNhanNuoiServiceImpl ===
    @Mock
    private BaiDangNhanNuoiRepository baiDangRepository;
    @Mock
    private ThuCungRepository thuCungRepository;
    @Mock
    private NguoiDungRepository nguoiDungRepository;
    @Mock
    private HinhAnhBaiDangRepository hinhAnhRepository;
    @Mock
    private HoSoYTeRepository hoSoYTeRepository;

    @InjectMocks
    private BaiDangNhanNuoiServiceImpl baiDangService;

    // === Mocks for HoSoNhanNuoiServiceImpl ===
    @Mock
    private HoSoNhanNuoiRepository hoSoRepository;
    @Mock
    private CauHoiKhaoSatRepository cauHoiKhaoSatRepository;
    @Mock
    private PhieuKhaoSatRepository phieuKhaoSatRepository;
    @Mock
    private CauTraLoiKhaoSatRepository cauTraLoiKhaoSatRepository;

    @InjectMocks
    private HoSoNhanNuoiServiceImpl hoSoService;

    // === Mocks for PhieuBanGiaoServiceImpl ===
    @Mock
    private PhieuBanGiaoRepository phieuBanGiaoRepository;

    @InjectMocks
    private PhieuBanGiaoServiceImpl phieuBanGiaoService;

    // === Mocks for BaoCaoServiceImpl ===
    @Mock
    private BaoCaoRepository baoCaoRepository;
    @Mock
    private DanhGiaBaoCaoRepository danhGiaRepository;
    @Mock
    private HinhAnhBaoCaoRepository hinhAnhBaoCaoRepository;

    @InjectMocks
    private BaoCaoServiceImpl baoCaoService;

    // === Mocks for DonHangServiceImpl ===
    @Mock
    private DonHangRepository donHangRepository;
    @Mock
    private ChiTietDonHangRepository chiTietDonHangRepository;
    @Mock
    private ChiTietGioHangRepository chiTietGioHangRepository;
    @Mock
    private GioHangRepository gioHangRepository;
    @Mock
    private SanPhamRepository sanPhamRepository;

    @InjectMocks
    private DonHangServiceImpl donHangService;

    // === Mocks for PhieuNhapServiceImpl ===
    @Mock
    private PhieuNhapRepository phieuNhapRepository;
    @Mock
    private ChiTietPhieuNhapRepository chiTietRepository;
    @Mock
    private com.example.petup.repositories.NhaCungCapRepository nhaCungCapRepository;

    @InjectMocks
    private PhieuNhapServiceImpl phieuNhapService;

    // === Mocks for DonUngHoServiceImpl ===
    @Mock
    private DonUngHoRepository donUngHoRepository;

    @InjectMocks
    private DonUngHoServiceImpl donUngHoService;

    private UUID userId;
    private UUID petId;
    private UUID postId;
    private NguoiDung activeUser;
    private ThuCung validPet;
    private BaiDangNhanNuoi activePost;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        petId = UUID.randomUUID();
        postId = UUID.randomUUID();

        activeUser = NguoiDung.builder()
                .id(userId)
                .email("customer@petup.vn")
                .hoTen("Nguyễn Văn A")
                .trangThai(true)
                .vaiTro(VaiTro.KHACH_HANG)
                .build();

        validPet = ThuCung.builder()
                .id(petId)
                .tenThuCung("Miu Miu")
                .loai("Mèo")
                .trangThai(TrangThaiThuCung.DANG_CHO_NHAN_NUOI)
                .build();

        activePost = BaiDangNhanNuoi.builder()
                .id(postId)
                .tieuDe("Tìm nhà cho bé Miu Miu")
                .thuCung(validPet)
                .nguoiDang(activeUser)
                .trangThai(true)
                .build();
    }

    // =========================================================================
    // 1. QUY TẮC BÀI ĐĂNG: Không thể công khai khi thú cưng chưa có xác nhận y tế
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 1: Không thể tạo bài đăng khi thú cưng chưa được bác sĩ thú y xác nhận đủ điều kiện")
    void testCannotCreatePostWhenPetNotClearedByVet() {
        when(nguoiDungRepository.findById(userId)).thenReturn(Optional.of(activeUser));
        when(thuCungRepository.findById(petId)).thenReturn(Optional.of(validPet));
        when(hoSoYTeRepository.findByThuCungId(petId)).thenReturn(Collections.emptyList());

        BaiDangNhanNuoiRequest request = new BaiDangNhanNuoiRequest();
        request.setThuCungId(petId);
        request.setTieuDe("Bé Miu cần tìm chủ mới");
        request.setTrangThai(true);

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            baiDangService.create(userId, request);
        });
        assertTrue(ex.getMessage().contains("chưa được bác sĩ thú y xác nhận"));
    }

    // =========================================================================
    // 2. QUY TẮC BÀI ĐĂNG: Chống tạo nhiều bài đăng active cho cùng một thú cưng
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 2: Chống tạo bài đăng trùng cho cùng một thú cưng khi đã có bài đăng đang hiển thị")
    void testCannotCreateDuplicateActivePostForSamePet() {
        when(nguoiDungRepository.findById(userId)).thenReturn(Optional.of(activeUser));
        when(thuCungRepository.findById(petId)).thenReturn(Optional.of(validPet));

        HoSoYTe clearedRecord = HoSoYTe.builder()
                .thuCung(validPet)
                .ketLuan(com.example.petup.enums.KetLuanKham.DU_DIEU_KIEN)
                .duDieuKienNhanNuoi(true)
                .build();
        when(hoSoYTeRepository.findByThuCungId(petId)).thenReturn(List.of(clearedRecord));
        when(baiDangRepository.findByThuCungIdAndTrangThaiAndNgayXoaIsNull(petId, true))
                .thenReturn(List.of(activePost));

        BaiDangNhanNuoiRequest request = new BaiDangNhanNuoiRequest();
        request.setThuCungId(petId);
        request.setTieuDe("Bài đăng trùng");
        request.setTrangThai(true);

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            baiDangService.create(userId, request);
        });
        assertTrue(ex.getMessage().contains("đã có một bài đăng nhận nuôi đang hiển thị"));
    }

    // =========================================================================
    // 3. QUY TẮC DANH SÁCH CÔNG KHAI: Thú cưng đã được nhận nuôi không xuất hiện
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 3: Bài đăng của thú cưng đã được nhận nuôi không xuất hiện trong danh sách active")
    void testAdoptedPetPostHiddenFromPublicActiveList() {
        ThuCung adoptedPet = ThuCung.builder()
                .id(UUID.randomUUID())
                .tenThuCung("Lu Lu")
                .trangThai(TrangThaiThuCung.DA_DUOC_NHAN_NUOI)
                .build();
        BaiDangNhanNuoi adoptedPost = BaiDangNhanNuoi.builder()
                .id(UUID.randomUUID())
                .thuCung(adoptedPet)
                .trangThai(true)
                .build();

        when(baiDangRepository.findByTrangThai(true)).thenReturn(List.of(adoptedPost, activePost));
        when(hinhAnhRepository.findByBaiDangIdOrderByThuTuAsc(activePost.getId())).thenReturn(Collections.emptyList());

        var activeList = baiDangService.getAllActive();
        assertEquals(1, activeList.size());
        assertEquals("Tìm nhà cho bé Miu Miu", activeList.get(0).getTieuDe());
    }

    // =========================================================================
    // 4. QUY TẮC HỒ SƠ: Chống nộp hồ sơ trùng cho cùng một bài đăng
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 4: Người dùng không thể nộp đơn trùng cho cùng một bài đăng khi đang có đơn chờ duyệt")
    void testAntiDuplicateAdoptionApplication() {
        when(nguoiDungRepository.findById(userId)).thenReturn(Optional.of(activeUser));
        when(baiDangRepository.findById(postId)).thenReturn(Optional.of(activePost));

        HoSoNhanNuoi existingApp = HoSoNhanNuoi.builder()
                .id(UUID.randomUUID())
                .nguoiDung(activeUser)
                .baiDang(activePost)
                .trangThai(TrangThaiNhanNuoi.CHO_DUYET)
                .build();

        when(hoSoRepository.findByNguoiDungIdAndBaiDangIdAndTrangThaiIn(
                eq(userId), eq(postId), anyList()))
                .thenReturn(List.of(existingApp));

        HoSoNhanNuoiRequest request = new HoSoNhanNuoiRequest();
        request.setBaiDangId(postId);
        request.setLyDo("Tôi rất yêu chó mèo");

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            hoSoService.taoHoSo(userId, request);
        });
        assertTrue(ex.getMessage().contains("đã có một hồ sơ nhận nuôi đang trong tiến trình xử lý"));
    }

    // =========================================================================
    // 6. QUY TẮC BÀN GIAO: Không thể bàn giao khi hồ sơ chưa được duyệt
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 6: Không thể lập phiếu bàn giao nếu hồ sơ chưa được duyệt (đang CHO_DUYET)")
    void testCannotCreateHandoverWhenApplicationNotApproved() {
        HoSoNhanNuoi pendingApp = HoSoNhanNuoi.builder()
                .id(UUID.randomUUID())
                .nguoiDung(activeUser)
                .baiDang(activePost)
                .trangThai(TrangThaiNhanNuoi.CHO_DUYET)
                .build();

        when(hoSoRepository.findById(pendingApp.getId())).thenReturn(Optional.of(pendingApp));

        com.example.petup.dtos.request.PhieuBanGiaoRequest req = new com.example.petup.dtos.request.PhieuBanGiaoRequest();
        req.setHoSoNhanNuoiId(pendingApp.getId());

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            phieuBanGiaoService.taoPhieu(userId, req);
        });
        assertTrue(ex.getMessage().contains("hồ sơ đã được duyệt"));
    }

    // =========================================================================
    // 7. QUY TẮC BÀN GIAO: Bàn giao thành công cập nhật thú cưng DA_DUOC_NHAN_NUOI,
    // đóng bài đăng
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 7: Xác nhận bàn giao chuyển thú cưng sang DA_DUOC_NHAN_NUOI, hồ sơ DA_BAN_GIAO và đóng bài đăng")
    void testConfirmHandoverTransitionsAllEntitiesConsistently() {
        UUID phieuId = UUID.randomUUID();
        HoSoNhanNuoi approvedApp = HoSoNhanNuoi.builder()
                .id(UUID.randomUUID())
                .nguoiDung(activeUser)
                .baiDang(activePost)
                .trangThai(TrangThaiNhanNuoi.DA_DUYET)
                .build();

        PhieuBanGiao phieu = PhieuBanGiao.builder()
                .id(phieuId)
                .hoSoNhanNuoi(approvedApp)
                .trangThai(TrangThaiBanGiao.CHO_BAN_GIAO)
                .build();

        when(phieuBanGiaoRepository.findById(phieuId)).thenReturn(Optional.of(phieu));
        when(nguoiDungRepository.findById(userId)).thenReturn(Optional.of(activeUser));
        when(phieuBanGiaoRepository.save(any(PhieuBanGiao.class))).thenAnswer(i -> i.getArgument(0));

        phieuBanGiaoService.xacNhanBanGiao(phieuId, userId, "https://image.url/proof.jpg", "Bàn giao thành công");

        assertEquals(TrangThaiBanGiao.DA_BAN_GIAO, phieu.getTrangThai());
        assertEquals(TrangThaiNhanNuoi.DA_BAN_GIAO, approvedApp.getTrangThai());
        assertEquals(TrangThaiThuCung.DA_DUOC_NHAN_NUOI, validPet.getTrangThai());
        assertFalse(activePost.getTrangThai());
        verify(thuCungRepository).save(validPet);
        verify(baiDangRepository).save(activePost);
    }

    // =========================================================================
    // 8. QUY TẮC BÁO CÁO: Chỉ gửi báo cáo khi hồ sơ đã DA_BAN_GIAO và trong vòng 1
    // năm
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 8: Không thể gửi báo cáo chăm sóc nếu chưa hoàn tất bàn giao thực tế")
    void testCannotSubmitReportWhenNotHandedOver() {
        HoSoNhanNuoi approvedApp = HoSoNhanNuoi.builder()
                .id(UUID.randomUUID())
                .nguoiDung(activeUser)
                .baiDang(activePost)
                .trangThai(TrangThaiNhanNuoi.DA_DUYET) // Chưa bàn giao
                .build();

        when(hoSoRepository.findById(approvedApp.getId())).thenReturn(Optional.of(approvedApp));

        BaoCaoRequest req = new BaoCaoRequest();
        req.setHoSoNhanNuoiId(approvedApp.getId());
        req.setTinhTrangSucKhoe(TinhTrangSucKhoeBaoCao.KHOE_MANH);
        req.setNoiDungChamSoc("Bé ăn ngủ tốt");

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            baoCaoService.taoBaoCao(userId, req);
        });
        assertTrue(ex.getMessage().contains("chưa được bàn giao thực tế"));
    }

    @Test
    @DisplayName("Quy tắc 9: Không thể gửi báo cáo trước ngày hạn (CHUA_DEN_HAN) và tính trạng thái động theo giờ VN")
    void testCannotSubmitReportBeforeDueDate() {
        UUID appGuid = UUID.randomUUID();
        HoSoNhanNuoi handedOverApp = HoSoNhanNuoi.builder()
                .id(appGuid)
                .nguoiDung(activeUser)
                .baiDang(activePost)
                .trangThai(TrangThaiNhanNuoi.DA_BAN_GIAO)
                .build();

        LocalDateTime nowVN = LocalDateTime.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        PhieuBanGiao recentHandover = PhieuBanGiao.builder()
                .hoSoNhanNuoi(handedOverApp)
                .trangThai(TrangThaiBanGiao.DA_BAN_GIAO)
                .ngayBanGiao(nowVN)
                .build();

        BaoCao ky1 = BaoCao.builder()
                .id(UUID.randomUUID())
                .hoSoNhanNuoi(handedOverApp)
                .lanBaoCao(1)
                .hanBaoCao(nowVN.plusDays(30))
                .ngayNop(null)
                .build();

        when(hoSoRepository.findById(appGuid)).thenReturn(Optional.of(handedOverApp));
        when(phieuBanGiaoRepository.findByHoSoNhanNuoiId(appGuid)).thenReturn(Optional.of(recentHandover));
        when(baoCaoRepository.findByHoSoNhanNuoiId(appGuid)).thenReturn(new java.util.ArrayList<>(java.util.List.of(ky1)));
        when(baoCaoRepository.findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(appGuid)).thenReturn(java.util.List.of(ky1));

        BaoCaoRequest req = new BaoCaoRequest();
        req.setHoSoNhanNuoiId(appGuid);
        req.setBaoCaoId(ky1.getId());
        req.setLanBaoCao(1);
        req.setTinhTrangSucKhoe(TinhTrangSucKhoeBaoCao.KHOE_MANH);
        req.setNoiDungChamSoc("Bé ăn ngủ tốt");

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            baoCaoService.taoBaoCao(userId, req);
        });
        assertTrue(ex.getMessage().contains("chưa đến hạn"));
    }

    @Test
    @DisplayName("Quy tắc 9b: Báo cáo DA_MAT chờ quản lý xác nhận mới khóa các kỳ sau; nếu yêu cầu bổ sung minh chứng thì người dùng gửi thêm rồi xác nhận mới khóa")
    void testSubmitDeceasedReportValidationAndManagerConfirmLockFlow() {
        UUID appGuid = UUID.randomUUID();
        UUID managerId = UUID.randomUUID();
        NguoiDung manager = NguoiDung.builder()
                .id(managerId)
                .hoTen("Quản lý PetUp")
                .vaiTro(VaiTro.QUAN_LY)
                .build();
        ThuCung adoptedPet = ThuCung.builder()
                .id(UUID.randomUUID())
                .tenThuCung("Miu")
                .loai("Mèo")
                .trangThai(TrangThaiThuCung.DA_DUOC_NHAN_NUOI)
                .build();
        BaiDangNhanNuoi adoptedPost = BaiDangNhanNuoi.builder()
                .id(UUID.randomUUID())
                .thuCung(adoptedPet)
                .trangThai(false)
                .build();
        HoSoNhanNuoi handedOverApp = HoSoNhanNuoi.builder()
                .id(appGuid)
                .nguoiDung(activeUser)
                .baiDang(adoptedPost)
                .trangThai(TrangThaiNhanNuoi.DA_BAN_GIAO)
                .build();

        LocalDateTime nowVN = LocalDateTime.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        PhieuBanGiao handover = PhieuBanGiao.builder()
                .hoSoNhanNuoi(handedOverApp)
                .trangThai(TrangThaiBanGiao.DA_BAN_GIAO)
                .ngayBanGiao(nowVN.minusDays(35))
                .build();

        BaoCao ky1 = BaoCao.builder()
                .id(UUID.randomUUID())
                .hoSoNhanNuoi(handedOverApp)
                .lanBaoCao(1)
                .hanBaoCao(nowVN.minusDays(5))
                .ngayNop(null)
                .daKhoa(false)
                .build();
        BaoCao ky2 = BaoCao.builder()
                .id(UUID.randomUUID())
                .hoSoNhanNuoi(handedOverApp)
                .lanBaoCao(2)
                .hanBaoCao(nowVN.plusDays(25))
                .ngayNop(null)
                .daKhoa(false)
                .build();

        when(hoSoRepository.findById(appGuid)).thenReturn(Optional.of(handedOverApp));
        when(phieuBanGiaoRepository.findByHoSoNhanNuoiId(appGuid)).thenReturn(Optional.of(handover));

        // 1. Thiếu ngày mất -> lỗi
        BaoCaoRequest missingDateReq = new BaoCaoRequest();
        missingDateReq.setHoSoNhanNuoiId(appGuid);
        missingDateReq.setTinhTrangSucKhoe(TinhTrangSucKhoeBaoCao.QUA_DOI);
        missingDateReq.setNguyenNhanMat("Bệnh nặng");
        assertThrows(BadRequestException.class, () -> baoCaoService.taoBaoCao(userId, missingDateReq));

        // 2. Người dùng gửi báo cáo QUA_DOI -> chưa xác nhận (ngayXacNhan == null), CHƯA khóa kỳ 2 và CHƯA đổi trạng thái thú cưng
        when(baoCaoRepository.findByHoSoNhanNuoiId(appGuid)).thenReturn(new java.util.ArrayList<>(List.of(ky1, ky2)));
        when(baoCaoRepository.findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(appGuid)).thenReturn(List.of(ky1, ky2));
        when(baoCaoRepository.save(any(BaoCao.class))).thenAnswer(inv -> inv.getArgument(0));

        BaoCaoRequest validDeceasedReq = new BaoCaoRequest();
        validDeceasedReq.setHoSoNhanNuoiId(appGuid);
        validDeceasedReq.setBaoCaoId(ky1.getId());
        validDeceasedReq.setLanBaoCao(1);
        validDeceasedReq.setTinhTrangSucKhoe(TinhTrangSucKhoeBaoCao.QUA_DOI);
        validDeceasedReq.setNgayThuCungMat(nowVN.toLocalDate().minusDays(2));
        validDeceasedReq.setNguyenNhanMat("Tai nạn giao thông");
        validDeceasedReq.setHinhAnhs(List.of("https://img.test/1.jpg"));

        var resp = baoCaoService.taoBaoCao(userId, validDeceasedReq);
        assertEquals(TinhTrangSucKhoeBaoCao.QUA_DOI, resp.getTinhTrangSucKhoe());
        assertFalse(Boolean.TRUE.equals(resp.getDaXacNhan()));
        assertNull(resp.getNgayXacNhan());
        assertFalse(Boolean.TRUE.equals(ky2.getDaKhoa()));
        assertEquals(TrangThaiThuCung.DA_DUOC_NHAN_NUOI, adoptedPet.getTrangThai());

        // 3. Quản lý đánh giá & xác nhận -> daXacNhan = true, khóa kỳ 2 (daKhoa = true) và cập nhật thú cưng DA_MAT
        when(baoCaoRepository.findById(ky1.getId())).thenReturn(Optional.of(ky1));
        when(nguoiDungRepository.findById(managerId)).thenReturn(Optional.of(manager));
        var confirmedResp = baoCaoService.xacNhanBaoCao(ky1.getId(), managerId);
        assertTrue(Boolean.TRUE.equals(confirmedResp.getDaXacNhan()));
        assertNotNull(confirmedResp.getNgayXacNhan());
        assertTrue(Boolean.TRUE.equals(ky2.getDaKhoa()));
        assertEquals(TrangThaiThuCung.DA_MAT, adoptedPet.getTrangThai());
    }

    // =========================================================================
    // 10. QUY TẮC ĐƠN HÀNG: Không thể hủy đơn hàng đã giao thành công (DA_GIAO)
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 10: Không thể hủy đơn hàng đã giao thành công để đảo ngược giao dịch")
    void testCannotCancelDeliveredOrder() {
        UUID orderId = UUID.randomUUID();
        DonHang deliveredOrder = DonHang.builder()
                .id(orderId)
                .nguoiDung(activeUser)
                .trangThai(TrangThaiDonHang.DA_GIAO)
                .build();

        when(donHangRepository.findById(orderId)).thenReturn(Optional.of(deliveredOrder));

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            donHangService.huy(orderId, userId);
        });
        assertTrue(ex.getMessage().contains("Đơn hàng đã giao thành công"));
    }

    // =========================================================================
    // 11. QUY TẮC NHẬP KHO: Không thể hoàn thành 2 lần hoặc hủy phiếu đã hoàn thành
    // & Tính đúng giá vốn bình quân gia quyền
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 11: Không thể xóa hoặc hoàn thành lại phiếu nhập đã hoàn thành để bảo toàn lịch sử tồn kho")
    void testCannotCancelCompletedStockReceipt() {
        UUID receiptId = UUID.randomUUID();
        PhieuNhap completedReceipt = PhieuNhap.builder()
                .id(receiptId)
                .trangThai(TrangThaiPhieuNhap.DA_HOAN_THANH)
                .build();

        when(phieuNhapRepository.findById(receiptId)).thenReturn(Optional.of(completedReceipt));

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            phieuNhapService.xoa(receiptId);
        });
        assertTrue(ex.getMessage().contains("Không thể xóa phiếu nhập đã hoàn thành"));

        BadRequestException ex2 = assertThrows(BadRequestException.class, () -> {
            phieuNhapService.hoanThanh(receiptId);
        });
        assertTrue(ex2.getMessage().contains("đã hoàn thành"));
    }

    @Test
    @DisplayName("Quy tắc 11c: Lưu phiếu nhập ở trạng thái BAN_NHAP không làm thay đổi tồn kho/giá vốn sản phẩm cho đến khi xác nhận hoàn thành")
    void testDraftImportDoesNotMutateProductUntilCompleted() {
        UUID prodId = UUID.randomUUID();
        SanPham existingProduct = SanPham.builder()
                .id(prodId)
                .tenSanPham("Cát vệ sinh mèo")
                .soLuongTon(20)
                .giaVon(new BigDecimal("100000.00"))
                .giaBan(new BigDecimal("150000.00"))
                .trangThai(TrangThaiSanPham.DANG_BAN)
                .build();

        UUID supplierId = UUID.randomUUID();
        com.example.petup.entities.NhaCungCap supplier = com.example.petup.entities.NhaCungCap.builder()
                .id(supplierId)
                .tenNhaCungCap("NCC Cát Mèo")
                .trangThai(true)
                .build();

        UUID draftId = UUID.randomUUID();
        java.util.List<PhieuNhap> savedReceipts = new java.util.ArrayList<>();
        java.util.List<ChiTietPhieuNhap> savedDetails = new java.util.ArrayList<>();

        when(nguoiDungRepository.findById(userId)).thenReturn(Optional.of(activeUser));
        when(nhaCungCapRepository.findById(supplierId)).thenReturn(Optional.of(supplier));
        when(sanPhamRepository.findById(prodId)).thenReturn(Optional.of(existingProduct));
        when(phieuNhapRepository.save(any(PhieuNhap.class))).thenAnswer(inv -> {
            PhieuNhap p = inv.getArgument(0);
            if (p.getId() == null)
                p.setId(draftId);
            savedReceipts.clear();
            savedReceipts.add(p);
            return p;
        });
        when(chiTietRepository.save(any(ChiTietPhieuNhap.class))).thenAnswer(inv -> {
            ChiTietPhieuNhap ct = inv.getArgument(0);
            savedDetails.add(ct);
            return ct;
        });
        when(chiTietRepository.findByPhieuNhapId(draftId)).thenAnswer(inv -> savedDetails);

        com.example.petup.dtos.request.PhieuNhapRequest req = new com.example.petup.dtos.request.PhieuNhapRequest();
        req.setNhaCungCapId(supplierId);
        req.setTrangThai(TrangThaiPhieuNhap.BAN_NHAP);
        com.example.petup.dtos.request.PhieuNhapRequest.ChiTietPhieuNhapRequest item = new com.example.petup.dtos.request.PhieuNhapRequest.ChiTietPhieuNhapRequest();
        item.setSanPhamId(prodId);
        item.setSoLuong(10);
        item.setDonGiaNhap(new BigDecimal("120000"));
        req.setChiTietPhieuNhaps(List.of(item));

        var draftResp = phieuNhapService.tao(userId, req);
        assertEquals(TrangThaiPhieuNhap.BAN_NHAP, draftResp.getTrangThai());
        // Chưa thay đổi gì ở sản phẩm
        assertEquals(20, existingProduct.getSoLuongTon());
        assertEquals(new BigDecimal("100000.00"), existingProduct.getGiaVon());
        verify(sanPhamRepository, never()).save(any(SanPham.class));

        // Khi xác nhận hoàn thành bản nháp -> mới cập nhật tồn kho & giá vốn bình quân
        when(phieuNhapRepository.findById(draftId)).thenReturn(Optional.of(savedReceipts.get(0)));
        var completedResp = phieuNhapService.hoanThanh(draftId);
        assertEquals(TrangThaiPhieuNhap.DA_HOAN_THANH, completedResp.getTrangThai());
        assertEquals(30, existingProduct.getSoLuongTon());
        assertEquals(new BigDecimal("106666.67"), existingProduct.getGiaVon());
        assertEquals(new BigDecimal("150000.00"), existingProduct.getGiaBan());
    }

    @Test
    @DisplayName("Quy tắc 11b: Nhập hàng tính đúng giá vốn bình quân gia quyền ((20*100000 + 10*120000)/30 = 106666.67) và giữ nguyên giá bán")
    void testWeightedAverageCostAndInventoryUpdateOnImport() {
        UUID prodId = UUID.randomUUID();
        SanPham existingProduct = SanPham.builder()
                .id(prodId)
                .tenSanPham("Hạt Royal Canin")
                .soLuongTon(20)
                .giaVon(new BigDecimal("100000.00"))
                .giaBan(new BigDecimal("150000.00"))
                .trangThai(TrangThaiSanPham.DANG_BAN)
                .build();

        UUID supplierId = UUID.randomUUID();
        com.example.petup.entities.NhaCungCap supplier = com.example.petup.entities.NhaCungCap.builder()
                .id(supplierId)
                .tenNhaCungCap("Cty TNHH Royal Canin VN")
                .trangThai(true)
                .build();

        when(nguoiDungRepository.findById(userId)).thenReturn(Optional.of(activeUser));
        when(nhaCungCapRepository.findById(supplierId)).thenReturn(Optional.of(supplier));
        when(sanPhamRepository.findById(prodId)).thenReturn(Optional.of(existingProduct));
        when(phieuNhapRepository.save(any(PhieuNhap.class))).thenAnswer(inv -> {
            PhieuNhap p = inv.getArgument(0);
            if (p.getId() == null)
                p.setId(UUID.randomUUID());
            return p;
        });
        when(chiTietRepository.findByPhieuNhapId(any())).thenReturn(Collections.emptyList());

        com.example.petup.dtos.request.PhieuNhapRequest req = new com.example.petup.dtos.request.PhieuNhapRequest();
        req.setNhaCungCapId(supplierId);
        com.example.petup.dtos.request.PhieuNhapRequest.ChiTietPhieuNhapRequest item = new com.example.petup.dtos.request.PhieuNhapRequest.ChiTietPhieuNhapRequest();
        item.setSanPhamId(prodId);
        item.setSoLuong(10);
        item.setDonGiaNhap(new BigDecimal("120000"));
        req.setChiTietPhieuNhaps(List.of(item));

        phieuNhapService.tao(userId, req);

        assertEquals(30, existingProduct.getSoLuongTon());
        assertEquals(new BigDecimal("106666.67"), existingProduct.getGiaVon());
        assertEquals(new BigDecimal("150000.00"), existingProduct.getGiaBan());
    }

    // =========================================================================
    // 12. QUY TẮC ỦNG HỘ: Ủng hộ bằng tiền phải có số tiền lớn hơn 0
    // =========================================================================
    @Test
    @DisplayName("Quy tắc 12: Ủng hộ bằng tiền phải có số tiền lớn hơn 0")
    void testCashDonationRequiresPositiveAmount() {
        DonUngHoRequest req = new DonUngHoRequest();
        req.setLoaiUngHo("TIEN_MAT");
        req.setSoTien(BigDecimal.ZERO);
        req.setHoTen("Lê Văn B");

        BadRequestException ex = assertThrows(BadRequestException.class, () -> {
            donUngHoService.taoDonUngHo(userId, req);
        });
        assertTrue(ex.getMessage().contains("Số tiền ủng hộ phải lớn hơn 0"));
    }
}
