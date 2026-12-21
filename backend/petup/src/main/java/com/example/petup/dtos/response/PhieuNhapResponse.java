package com.example.petup.dtos.response;

import com.example.petup.enums.TrangThaiPhieuNhap;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
public class PhieuNhapResponse {
    private UUID id;
    private UUID nhanVienId;
    private String tenNhanVien;
    private LocalDateTime ngayNhap;
    private BigDecimal tongTien;
    private UUID nhaCungCapId;
    private String tenNhaCungCap;
    private String soDienThoaiNhaCungCap;
    private String nhaCungCap;
    private TrangThaiPhieuNhap trangThai;
    private String ghiChu;
    private List<ChiTietPhieuNhapResponse> chiTietPhieuNhaps;

    @Getter
    @Setter
    @Builder
    public static class ChiTietPhieuNhapResponse {
        private UUID id;
        private UUID sanPhamId;
        private String tenSanPham;
        private Integer soLuong;
        private BigDecimal donGiaNhap;
        private BigDecimal thanhTien;
    }
}
