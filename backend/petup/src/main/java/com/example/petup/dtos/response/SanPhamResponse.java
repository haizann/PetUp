package com.example.petup.dtos.response;

import com.example.petup.enums.TrangThaiSanPham;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Builder
public class SanPhamResponse {
    private UUID id;
    private UUID danhMucId;
    private String tenDanhMuc;
    private String tenSanPham;
    private String moTa;
    private String thuongHieu;
    private String xuatXu;
    private BigDecimal giaVon;
    private BigDecimal giaBan;

    public BigDecimal getGiaVon() {
        return giaVon;
    }

    public void setGiaVon(BigDecimal giaVon) {
        this.giaVon = giaVon;
    }
    private BigDecimal phanTramGiam;
    private BigDecimal giaSauGiam;
    private Integer soLuongTon;
    private String donViTinh;
    private TrangThaiSanPham trangThai;
    private String duongDanAnh;
    private LocalDateTime ngayTao;
    private LocalDateTime ngayCapNhat;
}
