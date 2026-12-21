package com.example.petup.repositories;

import com.example.petup.entities.CauTraLoiKhaoSat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CauTraLoiKhaoSatRepository extends JpaRepository<CauTraLoiKhaoSat, UUID> {
    List<CauTraLoiKhaoSat> findByPhieuKhaoSatId(UUID phieuKhaoSatId);
    List<CauTraLoiKhaoSat> findByCauHoiId(UUID cauHoiId);
}
