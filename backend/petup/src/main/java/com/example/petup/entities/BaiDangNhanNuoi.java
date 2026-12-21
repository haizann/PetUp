package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "bai_dang_nhan_nuoi")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BaiDangNhanNuoi {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "thu_cung_id")
    private ThuCung thuCung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dang_id")
    private NguoiDung nguoiDang;

    @Column(name = "tieu_de")
    private String tieuDe;

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String noiDung;

    @Column(name = "ngay_dang")
    private LocalDateTime ngayDang;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    @Column(name = "trang_thai")
    private Boolean trangThai;

    @Column(name = "ngay_xoa", nullable = true)
    private LocalDateTime ngayXoa;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "baiDang", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @OrderBy("laAnhDaiDien DESC, thuTu ASC")
    @Builder.Default
    private List<HinhAnhBaiDang> hinhAnhBaiDangs = new ArrayList<>();

    @OneToMany(mappedBy = "baiDang", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<HoSoNhanNuoi> hoSoNhanNuois = new ArrayList<>();
}
