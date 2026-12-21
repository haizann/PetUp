package com.example.petup.entities;

import com.example.petup.enums.TrangThaiSanPham;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "san_pham")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SanPham {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "danh_muc_id")
    private DanhMucSanPham danhMuc;

    @Column(name = "ten_san_pham")
    private String tenSanPham;

    @Column(name = "mo_ta", columnDefinition = "TEXT")
    private String moTa;

    @Column(name = "thuong_hieu")
    private String thuongHieu;

    @Column(name = "xuat_xu")
    private String xuatXu;

    @Column(name = "gia_von")
    private BigDecimal giaVon;

    public BigDecimal getGiaVon() {
        return giaVon;
    }

    public void setGiaVon(BigDecimal giaVon) {
        this.giaVon = giaVon;
    }

    @Column(name = "gia_ban")
    private BigDecimal giaBan;

    @Column(name = "phan_tram_giam")
    private BigDecimal phanTramGiam;

    @Column(name = "so_luong_ton")
    private Integer soLuongTon;

    @Column(name = "don_vi_tinh")
    private String donViTinh;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai")
    private TrangThaiSanPham trangThai;

    @Column(name = "duong_dan_anh", length = 1000)
    private String duongDanAnh;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    @Column(name = "ngay_xoa", nullable = true)
    private LocalDateTime ngayXoa;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "sanPham", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<ChiTietDonHang> chiTietDonHangs = new ArrayList<>();

    @OneToMany(mappedBy = "sanPham", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<ChiTietGioHang> chiTietGioHangs = new ArrayList<>();

    @OneToMany(mappedBy = "sanPham", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<ChiTietPhieuNhap> chiTietPhieuNhaps = new ArrayList<>();
}
