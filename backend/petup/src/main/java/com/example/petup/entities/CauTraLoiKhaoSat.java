package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "cau_tra_loi_khao_sat")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CauTraLoiKhaoSat {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phieu_khao_sat_id")
    private PhieuKhaoSat phieuKhaoSat;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cau_hoi_id")
    private CauHoiKhaoSat cauHoi;

    @Column(name = "cau_tra_loi", columnDefinition = "TEXT")
    private String cauTraLoi;

    @Column(name = "duong_dan_anh", length = 1000)
    private String duongDanAnh;
}
