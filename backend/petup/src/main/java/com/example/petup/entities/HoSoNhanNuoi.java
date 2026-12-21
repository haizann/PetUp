package com.example.petup.entities;

import com.example.petup.enums.TrangThaiNhanNuoi;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "ho_so_nhan_nuoi", indexes = {
        @Index(name = "idx_ho_so_nguoi_dung_thu_cung", columnList = "nguoi_dung_id, thu_cung_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoSoNhanNuoi {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "nguoi_dung_id", nullable = false)
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_dang_id")
    private BaiDangNhanNuoi baiDang;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "thu_cung_id", nullable = false)
    private ThuCung thuCung;

    @Column(name = "ly_do", columnDefinition = "TEXT")
    private String lyDo;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai")
    private TrangThaiNhanNuoi trangThai;

    @Column(name = "ngay_gui")
    private LocalDateTime ngayGui;

    @Column(name = "ngay_duyet", nullable = true)
    private LocalDateTime ngayDuyet;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_duyet_id", nullable = true)
    private NguoiDung nguoiDuyet;

    @Column(name = "ly_do_huy", columnDefinition = "TEXT")
    private String lyDoHuy;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "hoSoNhanNuoi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<PhieuBanGiao> phieuBanGiaos = new ArrayList<>();

    @OneToMany(mappedBy = "hoSoNhanNuoi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<PhieuKhaoSat> phieuKhaoSats = new ArrayList<>();

    @OneToMany(mappedBy = "hoSoNhanNuoi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<BaoCao> baoCaos = new ArrayList<>();

    @OneToMany(mappedBy = "hoSoNhanNuoi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<DonHang> donHangs = new ArrayList<>();
}
