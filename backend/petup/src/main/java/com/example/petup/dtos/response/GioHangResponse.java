package com.example.petup.dtos.response;

import com.example.petup.enums.TrangThaiSanPham;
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
public class GioHangResponse {
    private UUID id;
    private UUID nguoiDungId;
    private List<ChiTietGioHangResponse> chiTietGioHangs;
    private BigDecimal tongTien;
    private Integer tongSoLuong;
    private LocalDateTime ngayCapNhat;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChiTietGioHangResponse {
        private UUID id;
        private UUID sanPhamId;
        private String tenSanPham;
        private String donViTinh;
        private String duongDanAnh;
        private BigDecimal giaBan;
        private BigDecimal phanTramGiam;
        private BigDecimal giaSauGiam;
        private Integer soLuong;
        private Integer soLuongTon;
        private TrangThaiSanPham trangThaiSanPham;
        private BigDecimal thanhTien;
        private LocalDateTime ngayThem;
    }
}
