package com.example.petup.dtos.request;

import com.example.petup.enums.TrangThaiPhieuNhap;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PhieuNhapRequest {

    private UUID nhaCungCapId;
    private String nhaCungCap;
    private String ghiChu;
    private TrangThaiPhieuNhap trangThai;

    @NotEmpty(message = "Danh sách chi tiết nhập không được để trống")
    @Valid
    private List<ChiTietPhieuNhapRequest> chiTietPhieuNhaps;

    public UUID getNhaCungCapId() {
        return nhaCungCapId;
    }

    public void setNhaCungCapId(UUID nhaCungCapId) {
        this.nhaCungCapId = nhaCungCapId;
    }

    public String getNhaCungCap() {
        return nhaCungCap;
    }

    public void setNhaCungCap(String nhaCungCap) {
        this.nhaCungCap = nhaCungCap;
    }

    public String getGhiChu() {
        return ghiChu;
    }

    public void setGhiChu(String ghiChu) {
        this.ghiChu = ghiChu;
    }

    public TrangThaiPhieuNhap getTrangThai() {
        return trangThai;
    }

    public void setTrangThai(TrangThaiPhieuNhap trangThai) {
        this.trangThai = trangThai;
    }

    public List<ChiTietPhieuNhapRequest> getChiTietPhieuNhaps() {
        return chiTietPhieuNhaps;
    }

    public void setChiTietPhieuNhaps(List<ChiTietPhieuNhapRequest> chiTietPhieuNhaps) {
        this.chiTietPhieuNhaps = chiTietPhieuNhaps;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChiTietPhieuNhapRequest {
        // Trường hợp 1: Nhập thêm cho sản phẩm đã tồn tại (truyền sanPhamId)
        private UUID sanPhamId;

        // Trường hợp 2: Nhập sản phẩm mới chưa tồn tại (sanPhamId = null, truyền thông tin sản phẩm mới)
        private UUID danhMucId;
        private String tenSanPham;
        private BigDecimal giaBan;
        private String donViTinh;
        private String moTa;
        private String thuongHieu;
        private String xuatXu;
        private String duongDanAnh;

        @NotNull(message = "Số lượng nhập không được để trống")
        @Positive(message = "Số lượng nhập phải lớn hơn 0")
        private Integer soLuong;

        @NotNull(message = "Đơn giá nhập không được để trống")
        @PositiveOrZero(message = "Đơn giá nhập phải lớn hơn hoặc bằng 0")
        private BigDecimal donGiaNhap;

        public UUID getSanPhamId() {
            return sanPhamId;
        }

        public void setSanPhamId(UUID sanPhamId) {
            this.sanPhamId = sanPhamId;
        }

        public UUID getDanhMucId() {
            return danhMucId;
        }

        public void setDanhMucId(UUID danhMucId) {
            this.danhMucId = danhMucId;
        }

        public String getTenSanPham() {
            return tenSanPham;
        }

        public void setTenSanPham(String tenSanPham) {
            this.tenSanPham = tenSanPham;
        }

        public BigDecimal getGiaBan() {
            return giaBan;
        }

        public void setGiaBan(BigDecimal giaBan) {
            this.giaBan = giaBan;
        }

        public String getDonViTinh() {
            return donViTinh;
        }

        public void setDonViTinh(String donViTinh) {
            this.donViTinh = donViTinh;
        }

        public String getMoTa() {
            return moTa;
        }

        public void setMoTa(String moTa) {
            this.moTa = moTa;
        }

        public String getThuongHieu() {
            return thuongHieu;
        }

        public void setThuongHieu(String thuongHieu) {
            this.thuongHieu = thuongHieu;
        }

        public String getXuatXu() {
            return xuatXu;
        }

        public void setXuatXu(String xuatXu) {
            this.xuatXu = xuatXu;
        }

        public String getDuongDanAnh() {
            return duongDanAnh;
        }

        public void setDuongDanAnh(String duongDanAnh) {
            this.duongDanAnh = duongDanAnh;
        }

        public Integer getSoLuong() {
            return soLuong;
        }

        public void setSoLuong(Integer soLuong) {
            this.soLuong = soLuong;
        }

        public BigDecimal getDonGiaNhap() {
            return donGiaNhap;
        }

        public void setDonGiaNhap(BigDecimal donGiaNhap) {
            this.donGiaNhap = donGiaNhap;
        }
    }
}
