package com.example.petup.repositories;

import com.example.petup.entities.HinhAnhBaoCao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface HinhAnhBaoCaoRepository extends JpaRepository<HinhAnhBaoCao, UUID> {
    List<HinhAnhBaoCao> findByBaoCaoIdOrderByThuTuAsc(UUID baoCaoId);
    void deleteByBaoCaoId(UUID baoCaoId);
}
