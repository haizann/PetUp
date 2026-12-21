package com.example.petup.repositories;

import com.example.petup.entities.GioHang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface GioHangRepository extends JpaRepository<GioHang, UUID> {
    Optional<GioHang> findByNguoiDungId(UUID nguoiDungId);
}
