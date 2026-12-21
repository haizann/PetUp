package com.example.petup.repositories;

import com.example.petup.entities.ChiTietPhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChiTietPhieuNhapRepository extends JpaRepository<ChiTietPhieuNhap, UUID> {
    List<ChiTietPhieuNhap> findByPhieuNhapId(UUID phieuNhapId);
    List<ChiTietPhieuNhap> findBySanPhamId(UUID sanPhamId);
}
