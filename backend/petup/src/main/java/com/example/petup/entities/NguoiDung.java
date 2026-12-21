package com.example.petup.entities;

import com.example.petup.enums.VaiTro;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "nguoi_dung")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NguoiDung {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @Column(name = "ten_dang_nhap", unique = true, length = 100)
    private String tenDangNhap;

    @Column(name = "email", unique = true, length = 255)
    private String email;

    @Column(name = "mat_khau", nullable = true)
    private String matKhau;

    @Column(name = "ho_ten")
    private String hoTen;

    @Column(name = "so_dien_thoai")
    private String soDienThoai;

    @Column(name = "dia_chi")
    private String diaChi;

    @Column(name = "ngay_sinh")
    private LocalDate ngaySinh;

    @Column(name = "gioi_tinh")
    private String gioiTinh;

    @Enumerated(EnumType.STRING)
    @Column(name = "vai_tro")
    private VaiTro vaiTro;

    @Column(name = "trang_thai")
    private Boolean trangThai;

    @Column(name = "anh_dai_dien", length = 500)
    private String anhDaiDien;

    @Column(name = "google_id", unique = true, length = 255)
    private String googleId;

    @Column(name = "google_email", length = 255)
    private String googleEmail;

    @Column(name = "nha_cung_cap_dang_nhap", length = 30)
    @Builder.Default
    private String nhaCungCapDangNhap = "LOCAL";

    @Column(name = "co_mat_khau")
    @Builder.Default
    private Boolean coMatKhau = true;

    @Column(name = "token_version")
    @Builder.Default
    private Integer tokenVersion = 0;

    @Column(name = "ma_khoi_phuc_mat_khau", length = 255)
    private String maKhoiPhucMatKhau;

    @Column(name = "han_khoi_phuc_mat_khau")
    private LocalDateTime hanKhoiPhucMatKhau;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    @Column(name = "ngay_xoa", nullable = true)
    private LocalDateTime ngayXoa;

    public boolean hasLocalPassword() {
        return matKhau != null && !matKhau.isBlank() && !Boolean.FALSE.equals(coMatKhau);
    }

    public boolean isGoogleLinked() {
        return googleId != null && !googleId.isBlank();
    }

    public int getSafeTokenVersion() {
        return tokenVersion != null ? tokenVersion : 0;
    }

    // ===== OneToMany =====

    @OneToMany(mappedBy = "nguoiDung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<DonHang> donHangs = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiDung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<GioHang> gioHangs = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiDung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<HoSoNhanNuoi> hoSoNhanNuois = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiDang", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<BaiDangNhanNuoi> baiDangNhanNuois = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiDung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<DonUngHo> donUngHos = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiDung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<CuocTroChuyen> cuocTroChuyens = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiGui", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<TinNhan> tinNhans = new ArrayList<>();

    @OneToMany(mappedBy = "nhanVien", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<PhieuNhap> phieuNhaps = new ArrayList<>();

    @OneToMany(mappedBy = "bacSi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<HoSoYTe> hoSoYTes = new ArrayList<>();

    @OneToMany(mappedBy = "nguoiDung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<CuocTroChuyenAi> cuocTroChuyenAis = new ArrayList<>();
}
