package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "phong_chat")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhongChat {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "khach_hang_id", nullable = false, unique = true)
    private NguoiDung khachHang;

    @Column(name = "trang_thai", length = 30)
    @Builder.Default
    private String trangThai = "DANG_MO";

    @Column(name = "tin_nhan_cuoi", length = 500)
    private String tinNhanCuoi;

    @Column(name = "thoi_gian_tin_nhan_cuoi")
    private LocalDateTime thoiGianTinNhanCuoi;

    @Column(name = "chua_doc_nhan_vien")
    @Builder.Default
    private Integer chuaDocNhanVien = 0;

    @Column(name = "chua_doc_khach_hang")
    @Builder.Default
    private Integer chuaDocKhachHang = 0;

    @Column(name = "ngay_tao")
    @Builder.Default
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "ngay_cap_nhat")
    @Builder.Default
    private LocalDateTime ngayCapNhat = LocalDateTime.now();
}
