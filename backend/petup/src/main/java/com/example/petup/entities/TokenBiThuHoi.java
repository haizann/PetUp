package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "token_bi_thu_hoi", indexes = {
        @Index(name = "idx_token_bi_thu_hoi_hash", columnList = "token_hash", unique = true),
        @Index(name = "idx_token_bi_thu_hoi_het_han", columnList = "het_han_luc")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TokenBiThuHoi {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "het_han_luc", nullable = false)
    private LocalDateTime hetHanLuc;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao;
}
