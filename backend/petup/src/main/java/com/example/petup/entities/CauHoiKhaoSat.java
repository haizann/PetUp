package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "cau_hoi_khao_sat")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CauHoiKhaoSat {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String noiDung;

    @Column(name = "loai_cau_hoi", length = 2000)
    private String loaiCauHoi;

    @Column(name = "thu_tu")
    private Integer thuTu;

    @Column(name = "bat_buoc")
    private Boolean batBuoc;

    @Column(name = "bat_buoc_minh_chung")
    @Builder.Default
    private Boolean batBuocMinhChung = false;

    @Column(name = "trang_thai")
    private Boolean trangThai;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    @Column(name = "ngay_xoa", nullable = true)
    private LocalDateTime ngayXoa;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "cauHoi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<CauTraLoiKhaoSat> cauTraLoiKhaoSats = new ArrayList<>();
}
