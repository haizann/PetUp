package com.example.petup.repositories;

import com.example.petup.entities.HinhAnhBaiDang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface HinhAnhBaiDangRepository extends JpaRepository<HinhAnhBaiDang, UUID> {
    List<HinhAnhBaiDang> findByBaiDangIdOrderByThuTuAsc(UUID baiDangId);
    List<HinhAnhBaiDang> findByBaiDangIdOrderByLaAnhDaiDienDescThuTuAsc(UUID baiDangId);
    Optional<HinhAnhBaiDang> findByBaiDangIdAndLaAnhDaiDien(UUID baiDangId, Boolean laAnhDaiDien);
}
