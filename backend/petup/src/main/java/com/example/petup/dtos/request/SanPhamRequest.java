package com.example.petup.dtos.request;

import com.example.petup.enums.TrangThaiSanPham;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Getter
@Setter
public class SanPhamRequest {

    @NotNull(message = "Danh mục không được để trống")
    private UUID danhMucId;

    @NotBlank(message = "Tên sản phẩm không được để trống")
    private String tenSanPham;

    private String moTa;
    private String thuongHieu;
    private String xuatXu;

    @PositiveOrZero(message = "Giá vốn không được âm")
    private BigDecimal giaVon = BigDecimal.ZERO;

    public BigDecimal getGiaVon() {
        return giaVon;
    }

    public void setGiaVon(BigDecimal giaVon) {
        this.giaVon = giaVon;
    }

    @NotNull(message = "Giá bán không được để trống")
    @PositiveOrZero
    private BigDecimal giaBan;

    @PositiveOrZero
    private BigDecimal phanTramGiam = BigDecimal.ZERO;

    @NotNull
    @PositiveOrZero
    private Integer soLuongTon = 0;

    private String donViTinh;
    private TrangThaiSanPham trangThai = TrangThaiSanPham.DANG_BAN;
    private String duongDanAnh;
}
