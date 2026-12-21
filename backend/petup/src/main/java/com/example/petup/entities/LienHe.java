package com.example.petup.entities;

import com.example.petup.enums.TrangThaiLienHe;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "lien_he", indexes = {
        @Index(name = "idx_lien_he_trang_thai_ngay_gui", columnList = "trang_thai, ngay_gui")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LienHe {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private NguoiDung nguoiDung;

    @Column(name = "ho_ten", nullable = false, length = 150)
    private String hoTen;

    @Column(name = "email", nullable = false, length = 255)
    private String email;

    @Column(name = "so_dien_thoai", length = 20)
    private String soDienThoai;

    @Column(name = "noi_dung", nullable = false, columnDefinition = "TEXT")
    private String noiDung;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 30)
    @Builder.Default
    private TrangThaiLienHe trangThai = TrangThaiLienHe.CHUA_XU_LY;

    @Column(name = "ghi_chu_phan_hoi", columnDefinition = "TEXT")
    private String ghiChuPhanHoi;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_xu_ly_id")
    private NguoiDung nguoiXuLy;

    @Column(name = "ngay_gui", nullable = false)
    private LocalDateTime ngayGui;

    @Column(name = "ngay_xu_ly")
    private LocalDateTime ngayXuLy;

    @PrePersist
    protected void onCreate() {
        if (ngayGui == null) {
            ngayGui = LocalDateTime.now();
        }
        if (trangThai == null) {
            trangThai = TrangThaiLienHe.CHUA_XU_LY;
        }
    }
}
