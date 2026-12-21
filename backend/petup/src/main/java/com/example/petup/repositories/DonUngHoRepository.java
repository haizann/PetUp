package com.example.petup.repositories;

import com.example.petup.entities.DonUngHo;
import com.example.petup.enums.TrangThaiUngHo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DonUngHoRepository extends JpaRepository<DonUngHo, UUID>, JpaSpecificationExecutor<DonUngHo> {
    List<DonUngHo> findByNguoiDungId(UUID nguoiDungId);
    List<DonUngHo> findByTrangThai(TrangThaiUngHo trangThai);
}
