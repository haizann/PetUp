package com.example.petup.dtos.response;

import com.example.petup.enums.LoaiDonHang;
import com.example.petup.enums.PhuongThucNhan;
import com.example.petup.enums.PhuongThucThanhToan;
import com.example.petup.enums.TrangThaiDonHang;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.enums.TrangThaiThanhToan;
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
public class DonHangResponse {
    private UUID id;
    private UUID nguoiDungId;
    private String tenNguoiDung;
    private String soDienThoaiNguoiDung;
    private String emailNguoiDung;

    // Thông tin đơn nhận nuôi liên kết (nếu mua kèm nhận nuôi nhận tại cửa
    // hàng/trung tâm)
    private UUID hoSoNhanNuoiId;
    private String trangThaiHoSoNhanNuoi;
    private Boolean canChonPhuongAnXuLy;
    private UUID phieuBanGiaoId;
    private String trangThaiBanGiaoThuCung;
    private String tenThuCungNhanNuoi;
    private String loaiThuCungNhanNuoi;
    private String hinhAnhThuCungNhanNuoi;
    private LocalDateTime ngayHenBanGiaoThuCung;

    private LocalDateTime ngayDat;
    private Integer tongSoSanPham;
    private BigDecimal tongTien;
    private BigDecimal phiVanChuyen;
    private LoaiDonHang loaiDonHang;
    private PhuongThucThanhToan phuongThucThanhToan;
    private TrangThaiThanhToan trangThaiThanhToan;
    private PhuongThucNhan phuongThucNhan;
    private String diaChiGiaoHang;
    private TrangThaiDonHang trangThai;
    private String ghiChu;

    // Thông tin thanh toán ngân hàng
    private LocalDateTime thoiGianThanhToan;
    private Boolean khachDaChuyenKhoan;
    private String anhMinhChungThanhToan;
    private String anhMinhChungGiaoHang;
    private BankTransferInfo thongTinChuyenKhoan;

    private List<ChiTietDonHangResponse> chiTietDonHangs;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChiTietDonHangResponse {
        private UUID id;
        private UUID sanPhamId;
        private String tenSanPham;
        private String donViTinh;
        private String duongDanAnh;
        private Integer soLuong;
        private BigDecimal donGia;
        private BigDecimal thanhTien;
        private Integer soLuongTonHienTai;
        private TrangThaiSanPham trangThaiSanPhamHienTai;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BankTransferInfo {
        private String bankCode;
        private String bankName;
        private String accountNo;
        private String accountName;
        private BigDecimal soTien;
        private String noiDungChuyenKhoan;
        private String qrUrl;
    }
}
