package com.example.petup.entities;

import com.example.petup.enums.TrangThaiUngHo;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "don_ung_ho")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonUngHo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id", nullable = true)
    private NguoiDung nguoiDung;

    @Column(name = "ho_ten")
    private String hoTen;

    @Column(name = "so_dien_thoai")
    private String soDienThoai;

    @Column(name = "loai_ung_ho")
    private String loaiUngHo;

    @Column(name = "so_tien", nullable = true)
    private BigDecimal soTien;

    @Column(name = "noi_dung_ung_ho", columnDefinition = "TEXT")
    private String noiDungUngHo;

    @Column(name = "phuong_thuc")
    private String phuongThuc;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai")
    private TrangThaiUngHo trangThai;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_xac_nhan_id", nullable = true)
    private NguoiDung nguoiXacNhan;

    @Column(name = "ngay_ung_ho")
    private LocalDateTime ngayUngHo;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;
}
