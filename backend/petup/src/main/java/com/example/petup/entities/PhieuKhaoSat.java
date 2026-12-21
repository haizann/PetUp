package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "phieu_khao_sat")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhieuKhaoSat {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ho_so_nhan_nuoi_id")
    private HoSoNhanNuoi hoSoNhanNuoi;

    @Column(name = "ngay_hoan_thanh")
    private LocalDateTime ngayHoanThanh;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "phieuKhaoSat", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<CauTraLoiKhaoSat> cauTraLoiKhaoSats = new ArrayList<>();
}
