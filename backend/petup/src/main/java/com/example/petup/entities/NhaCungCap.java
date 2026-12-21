package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "nha_cung_cap")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NhaCungCap {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @Column(name = "ten_nha_cung_cap", nullable = false, length = 255)
    private String tenNhaCungCap;

    @Column(name = "nguoi_dai_dien", length = 255)
    private String nguoiDaiDien;

    @Column(name = "so_dien_thoai", length = 20)
    private String soDienThoai;

    @Column(name = "email", length = 255)
    private String email;

    @Column(name = "dia_chi", length = 500)
    private String diaChi;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private Boolean trangThai = true;

    // ===== OneToMany: NHA_CUNG_CAP (1) ---- (N) PHIEU_NHAP =====

    @OneToMany(mappedBy = "nhaCungCap", fetch = FetchType.LAZY)
    @Builder.Default
    private List<PhieuNhap> phieuNhaps = new ArrayList<>();
}
