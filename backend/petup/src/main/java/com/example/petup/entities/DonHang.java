package com.example.petup.entities;

import com.example.petup.enums.*;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "don_hang")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonHang {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ho_so_nhan_nuoi_id", nullable = true)
    private HoSoNhanNuoi hoSoNhanNuoi;

    @Column(name = "ngay_dat")
    private LocalDateTime ngayDat;

    @Column(name = "tong_tien")
    private BigDecimal tongTien;

    @Enumerated(EnumType.STRING)
    @Column(name = "phuong_thuc_thanh_toan")
    private PhuongThucThanhToan phuongThucThanhToan;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai_thanh_toan")
    private TrangThaiThanhToan trangThaiThanhToan;

    @Enumerated(EnumType.STRING)
    @Column(name = "phuong_thuc_nhan")
    private PhuongThucNhan phuongThucNhan;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_don_hang", length = 30)
    @Builder.Default
    private LoaiDonHang loaiDonHang = LoaiDonHang.DON_LE;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", length = 30, columnDefinition = "VARCHAR(30)")
    private TrangThaiDonHang trangThai;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @Column(name = "dia_chi_giao_hang")
    private String diaChiGiaoHang;

    @Column(name = "thoi_gian_thanh_toan")
    private LocalDateTime thoiGianThanhToan;

    @Column(name = "khach_da_chuyen_khoan")
    @Builder.Default
    private Boolean khachDaChuyenKhoan = false;

    @Column(name = "anh_minh_chung_thanh_toan", length = 500)
    private String anhMinhChungThanhToan;

    @Column(name = "anh_minh_chung_giao_hang", length = 500)
    private String anhMinhChungGiaoHang;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "donHang", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<ChiTietDonHang> chiTietDonHangs = new ArrayList<>();
}
