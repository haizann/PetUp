package com.example.petup.repositories;

import com.example.petup.entities.TinNhanAi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TinNhanAiRepository extends JpaRepository<TinNhanAi, UUID> {
    List<TinNhanAi> findByCuocTroChuyenAiIdOrderByThoiGianGuiAsc(UUID cuocTroChuyenAiId);
}
