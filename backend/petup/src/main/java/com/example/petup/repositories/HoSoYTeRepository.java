package com.example.petup.repositories;

import com.example.petup.entities.HoSoYTe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface HoSoYTeRepository extends JpaRepository<HoSoYTe, UUID>, JpaSpecificationExecutor<HoSoYTe> {
    List<HoSoYTe> findByThuCungId(UUID thuCungId);
    List<HoSoYTe> findByThuCungIdOrderByNgayKiemTraDesc(UUID thuCungId);
    Optional<HoSoYTe> findTopByThuCungIdOrderByNgayKiemTraDesc(UUID thuCungId);
    List<HoSoYTe> findByBacSiId(UUID bacSiId);
}
