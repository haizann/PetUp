package com.example.petup.repositories;

import com.example.petup.entities.CuocTroChuyenAi;
import com.example.petup.enums.TrangThaiTroChuyen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CuocTroChuyenAiRepository extends JpaRepository<CuocTroChuyenAi, UUID> {
    List<CuocTroChuyenAi> findByNguoiDungIdOrderByNgayCapNhatDesc(UUID nguoiDungId);
    List<CuocTroChuyenAi> findByNguoiDungIdAndTrangThai(UUID nguoiDungId, TrangThaiTroChuyen trangThai);
}
