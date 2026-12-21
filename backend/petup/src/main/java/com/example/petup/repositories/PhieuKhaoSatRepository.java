package com.example.petup.repositories;

import com.example.petup.entities.PhieuKhaoSat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PhieuKhaoSatRepository extends JpaRepository<PhieuKhaoSat, UUID> {
    Optional<PhieuKhaoSat> findByHoSoNhanNuoiId(UUID hoSoNhanNuoiId);
    List<PhieuKhaoSat> findByHoSoNhanNuoiIdOrderByNgayHoanThanhDesc(UUID hoSoNhanNuoiId);
    List<PhieuKhaoSat> findAll();
}
