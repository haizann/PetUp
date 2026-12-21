package com.example.petup.entities;

import com.example.petup.enums.TinhTrangSucKhoeBaoCao;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "bao_cao", uniqueConstraints = {
        @UniqueConstraint(name = "uk_bao_cao_ho_so_lan", columnNames = {"ho_so_nhan_nuoi_id", "lan_bao_cao"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BaoCao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ho_so_nhan_nuoi_id")
    private HoSoNhanNuoi hoSoNhanNuoi;

    @Column(name = "lan_bao_cao")
    private Integer lanBaoCao;

    @Column(name = "han_bao_cao")
    private LocalDateTime hanBaoCao;

    @Column(name = "ngay_nop")
    private LocalDateTime ngayNop;

    @Column(name = "can_nang")
    private BigDecimal canNang;

    @Enumerated(EnumType.STRING)
    @Column(name = "tinh_trang_suc_khoe", length = 30, columnDefinition = "VARCHAR(30)")
    private TinhTrangSucKhoeBaoCao tinhTrangSucKhoe;

    @Column(name = "ngay_thu_cung_mat")
    private LocalDate ngayThuCungMat;

    @Column(name = "nguyen_nhan_mat", columnDefinition = "TEXT")
    private String nguyenNhanMat;

    @Column(name = "tinh_trang_an_uong", columnDefinition = "TEXT")
    private String tinhTrangAnUong;

    @Column(name = "tinh_trang_sinh_hoat", columnDefinition = "TEXT")
    private String tinhTrangSinhHoat;

    @Column(name = "tinh_trang_benh_ly", columnDefinition = "TEXT")
    private String tinhTrangBenhLy;

    @Column(name = "noi_dung_cham_soc", columnDefinition = "TEXT")
    private String noiDungChamSoc;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @Column(name = "da_khoa", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    @Builder.Default
    private Boolean daKhoa = false;

    @Column(name = "ngay_xac_nhan")
    private LocalDateTime ngayXacNhan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_xac_nhan_id")
    private NguoiDung nguoiXacNhan;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "baoCao", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("thuTu ASC")
    @Builder.Default
    private List<HinhAnhBaoCao> hinhAnhBaoCaos = new ArrayList<>();

    @OneToMany(mappedBy = "baoCao", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<DanhGiaBaoCao> danhGiaBaoCaos = new ArrayList<>();
}
