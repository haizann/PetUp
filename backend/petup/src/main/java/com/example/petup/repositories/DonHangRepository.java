package com.example.petup.repositories;

import com.example.petup.entities.DonHang;
import com.example.petup.enums.TrangThaiDonHang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DonHangRepository extends JpaRepository<DonHang, UUID>, JpaSpecificationExecutor<DonHang> {
    List<DonHang> findByNguoiDungId(UUID nguoiDungId);

    List<DonHang> findByTrangThai(TrangThaiDonHang trangThai);

    List<DonHang> findByNguoiDungIdOrderByNgayDatDesc(UUID nguoiDungId);

    List<DonHang> findByHoSoNhanNuoiIdOrderByNgayDatDesc(UUID hoSoNhanNuoiId);

    List<DonHang> findByHoSoNhanNuoiIdAndTrangThaiNot(UUID hoSoNhanNuoiId, TrangThaiDonHang trangThai);
}
