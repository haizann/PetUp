package com.example.petup.entities;

import com.example.petup.enums.TrangThaiTroChuyen;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "cuoc_tro_chuyen_ai")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CuocTroChuyenAi {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private NguoiDung nguoiDung;

    @Column(name = "tieu_de")
    private String tieuDe;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat")
    private LocalDateTime ngayCapNhat;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai")
    private TrangThaiTroChuyen trangThai;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "cuocTroChuyenAi", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<TinNhanAi> tinNhanAis = new ArrayList<>();
}
