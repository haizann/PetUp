package com.example.petup.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "lich_su_tiem_chung")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LichSuTiemChung {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "thu_cung_id")
    private ThuCung thuCung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vac_xin_id")
    private VacXin vacXin;

    @Column(name = "ngay_tiem")
    private LocalDateTime ngayTiem;

    @PrePersist
    void setNgayTiemOnCreate() {
        if (ngayTiem == null) {
            ngayTiem = LocalDateTime.now();
        }
    }

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;
}
