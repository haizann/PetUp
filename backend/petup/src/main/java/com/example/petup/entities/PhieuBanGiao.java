package com.example.petup.entities;

import com.example.petup.enums.TrangThaiBanGiao;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "phieu_ban_giao")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhieuBanGiao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ho_so_nhan_nuoi_id")
    private HoSoNhanNuoi hoSoNhanNuoi;

    @Column(name = "ngay_hen")
    private LocalDateTime ngayHen;

    @Column(name = "ngay_ban_giao", nullable = true)
    private LocalDateTime ngayBanGiao;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai")
    private TrangThaiBanGiao trangThai;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_ban_giao_id", nullable = true)
    private NguoiDung nguoiBanGiao;

    @Column(name = "duong_dan_anh")
    private String duongDanAnh;

    @Column(name = "anh_ban_giao_san_pham", length = 500)
    private String anhBanGiaoSanPham;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;
}
