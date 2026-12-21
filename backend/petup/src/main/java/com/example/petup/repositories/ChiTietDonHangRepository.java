package com.example.petup.repositories;

import com.example.petup.entities.ChiTietDonHang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChiTietDonHangRepository extends JpaRepository<ChiTietDonHang, UUID> {
    List<ChiTietDonHang> findByDonHangId(UUID donHangId);
    List<ChiTietDonHang> findBySanPhamId(UUID sanPhamId);
}
