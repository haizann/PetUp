package com.example.petup.repositories;

import com.example.petup.entities.ChiTietGioHang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ChiTietGioHangRepository extends JpaRepository<ChiTietGioHang, UUID> {
    List<ChiTietGioHang> findByGioHangId(UUID gioHangId);

    Optional<ChiTietGioHang> findByGioHangIdAndSanPhamId(UUID gioHangId, UUID sanPhamId);

    void deleteByGioHangId(UUID gioHangId);
}
