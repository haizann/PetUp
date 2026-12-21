package com.example.petup.repositories;

import com.example.petup.entities.TinNhan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TinNhanRepository extends JpaRepository<TinNhan, UUID> {
    List<TinNhan> findByCuocTroChuyenIdOrderByThoiGianGuiAsc(UUID cuocTroChuyenId);
    List<TinNhan> findByNguoiGuiIdAndDaDoc(UUID nguoiGuiId, Boolean daDoc);
    long countByCuocTroChuyenIdAndDaDoc(UUID cuocTroChuyenId, Boolean daDoc);
}
