package com.example.petup.entities;

import com.example.petup.enums.NhomTuoiThuCung;
import com.example.petup.enums.TrangThaiThuCung;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "thu_cung")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThuCung {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @Column(name = "ten_thu_cung")
    private String tenThuCung;

    @Column(name = "loai")
    private String loai;

    @Column(name = "gioi_tinh")
    private String gioiTinh;

    @Enumerated(EnumType.STRING)
    @Column(name = "nhom_tuoi", length = 20)
    private NhomTuoiThuCung nhomTuoi;

    @Column(name = "can_nang")
    private BigDecimal canNang;

    @Column(name = "mo_ta", columnDefinition = "TEXT")
    private String moTa;

    @Column(name = "hinh_anh", length = 1000)
    private String hinhAnh;

    @Column(name = "dia_chi_cuu_ho")
    private String diaChiCuuHo;

    @Column(name = "nguon_tiep_nhan")
    @Builder.Default
    private String nguonTiepNhan = "TRUNG_TAM_CUU_TRO"; // Nguồn tiếp nhận mặc định: TRUNG_TAM_CUU_TRO

    @Column(name = "ngay_tiep_nhan")
    private LocalDate ngayTiepNhan;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", columnDefinition = "VARCHAR(50)")
    private TrangThaiThuCung trangThai;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    @Column(name = "ngay_xoa", nullable = true)
    private LocalDateTime ngayXoa;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "thuCung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<BaiDangNhanNuoi> baiDangNhanNuois = new ArrayList<>();

    @OneToMany(mappedBy = "thuCung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<LichSuTiemChung> lichSuTiemChungs = new ArrayList<>();

    @OneToMany(mappedBy = "thuCung", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<HoSoYTe> hoSoYTes = new ArrayList<>();
}
