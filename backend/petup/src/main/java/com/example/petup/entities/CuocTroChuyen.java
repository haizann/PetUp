package com.example.petup.entities;

import com.example.petup.enums.TrangThaiTroChuyen;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "cuoc_tro_chuyen")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CuocTroChuyen {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nhan_vien_id", nullable = true)
    private NguoiDung nhanVien;

    @Column(name = "tieu_de")
    private String tieuDe;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai")
    private TrangThaiTroChuyen trangThai;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "cuocTroChuyen", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<TinNhan> tinNhans = new ArrayList<>();
}
