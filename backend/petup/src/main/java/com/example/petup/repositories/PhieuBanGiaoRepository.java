package com.example.petup.repositories;

import com.example.petup.entities.PhieuBanGiao;
import com.example.petup.enums.TrangThaiBanGiao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PhieuBanGiaoRepository extends JpaRepository<PhieuBanGiao, UUID>, JpaSpecificationExecutor<PhieuBanGiao> {
    Optional<PhieuBanGiao> findByHoSoNhanNuoiId(UUID hoSoNhanNuoiId);
    List<PhieuBanGiao> findByHoSoNhanNuoiNguoiDungId(UUID nguoiDungId);
    List<PhieuBanGiao> findByTrangThai(TrangThaiBanGiao trangThai);
    List<PhieuBanGiao> findByNguoiBanGiaoId(UUID nguoiBanGiaoId);
}
