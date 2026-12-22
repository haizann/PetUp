package com.example.petup.entities;

import com.example.petup.enums.KetLuanKham;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ho_so_y_te")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoSoYTe {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "thu_cung_id")
    private ThuCung thuCung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bac_si_id")
    private NguoiDung bacSi;

    @Column(name = "can_nang")
    private BigDecimal canNang;

    @Column(name = "tinh_trang_suc_khoe", columnDefinition = "TEXT")
    private String tinhTrangSucKhoe;

    @Column(name = "benh_ly", columnDefinition = "TEXT")
    private String benhLy;

    @Enumerated(EnumType.STRING)
    @Column(name = "ket_luan")
    private KetLuanKham ketLuan;

    @Column(name = "du_dieu_kien_nhan_nuoi")
    private Boolean duDieuKienNhanNuoi;

    @Column(name = "ngay_kiem_tra")
    private LocalDateTime ngayKiemTra;

    @PrePersist
    void setNgayKiemTraOnCreate() {
        if (ngayKiemTra == null) {
            ngayKiemTra = LocalDateTime.now();
        }
    }

    @Column(name = "duong_dan_anh", columnDefinition = "TEXT")
    private String duongDanAnh;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;
}
