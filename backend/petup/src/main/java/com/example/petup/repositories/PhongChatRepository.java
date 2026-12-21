package com.example.petup.repositories;

import com.example.petup.entities.PhongChat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PhongChatRepository extends JpaRepository<PhongChat, UUID> {
    Optional<PhongChat> findByKhachHangId(UUID khachHangId);
    List<PhongChat> findAllByOrderByThoiGianTinNhanCuoiDescNgayTaoDesc();
}
