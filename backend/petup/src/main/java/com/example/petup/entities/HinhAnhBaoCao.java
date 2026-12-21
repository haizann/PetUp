package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "hinh_anh_bao_cao")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HinhAnhBaoCao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bao_cao_id", nullable = false)
    private BaoCao baoCao;

    @Column(name = "duong_dan_anh", columnDefinition = "TEXT", nullable = false)
    private String duongDanAnh;

    @Column(name = "thu_tu")
    private Integer thuTu;
}
