package com.example.petup.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhieuKhaoSatDetailResponse {
    private UUID hoSoId;
    private UUID hoSoNhanNuoiId;
    private UUID phieuKhaoSatId;
    private LocalDateTime ngayHoanThanh;
    private String trangThaiHoSo;
    private String lyDoNhanNuoi;
    private String lyDoHuy;
    private LocalDateTime ngayGui;
    private LocalDateTime ngayDuyet;
    private String tenNguoiDuyet;

    // Thông tin hẹn lịch & bàn giao thực tế
    private UUID phieuBanGiaoId;
    private String trangThaiBanGiao;
    private LocalDateTime ngayHen;
    private String ghiChuHen;
    private LocalDateTime ngayBanGiaoThucTe;
    private String ghiChuBanGiao;
    private String duongDanAnhBanGiao;
    private String tenNguoiBanGiao;

    // A. Người đăng ký
    private NguoiDangKyInfo nguoiDangKy;

    // B. Thú cưng
    private ThuCungInfo thuCung;

    // C. Chi tiết khảo sát
    private Boolean coPhieuKhaoSat;
    private List<CauHoiTraLoiItem> danhSachKhaoSat;
    private List<CauHoiTraLoiItem> cauHoiTraLoiList;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class NguoiDangKyInfo {
        private UUID id;
        private String hoTen;
        private String soDienThoai;
        private String email;
        private String diaChi;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ThuCungInfo {
        private UUID id;
        private String tenThuCung;
        private String loai;
        private String gioiTinh;
        private String nhomTuoi;
        private BigDecimal canNang;
        private String hinhAnh;
        private String diaChiCuuHo;
        private String trangThai;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CauHoiTraLoiItem {
        private UUID cauHoiId;
        private Integer thuTu;
        private String noiDungCauHoi;
        private String loaiCauHoi;
        private Boolean batBuoc;
        private Boolean batBuocMinhChung;
        private String cauTraLoi;
        private String duongDanAnh;
        private Boolean daTraLoi;
    }
}
