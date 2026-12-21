package com.example.petup.entities;

import com.example.petup.enums.LoaiDoiTuongVacXin;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "vac_xin")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VacXin {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @Column(name = "ten_vac_xin")
    private String tenVacXin;

    @Enumerated(EnumType.STRING)
    @Column(name = "doi_tuong", length = 20, nullable = false)
    @Builder.Default
    private LoaiDoiTuongVacXin doiTuong = LoaiDoiTuongVacXin.CA_HAI;

    @Column(name = "cong_dung", columnDefinition = "TEXT")
    private String congDung;

    @Column(name = "cach_su_dung", columnDefinition = "TEXT")
    private String cachSuDung;

    @Column(name = "luu_y", columnDefinition = "TEXT")
    private String luuY;

    // ===== OneToMany =====

    @OneToMany(mappedBy = "vacXin", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<LichSuTiemChung> lichSuTiemChungs = new ArrayList<>();
}
