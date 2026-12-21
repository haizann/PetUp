package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "hinh_anh_bai_dang")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HinhAnhBaiDang {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_dang_id")
    private BaiDangNhanNuoi baiDang;

    @Column(name = "duong_dan_anh", columnDefinition = "TEXT")
    private String duongDanAnh;

    @Column(name = "la_anh_dai_dien")
    private Boolean laAnhDaiDien;

    @Column(name = "thu_tu")
    private Integer thuTu;
}
