package com.example.petup.repositories;

import com.example.petup.entities.LichSuTiemChung;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LichSuTiemChungRepository extends JpaRepository<LichSuTiemChung, UUID> {

    @EntityGraph(attributePaths = {"thuCung", "vacXin"})
    List<LichSuTiemChung> findByThuCungId(UUID thuCungId);

    @EntityGraph(attributePaths = {"thuCung", "vacXin"})
    List<LichSuTiemChung> findByVacXinId(UUID vacXinId);
}
