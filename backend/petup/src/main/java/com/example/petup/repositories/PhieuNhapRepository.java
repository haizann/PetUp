package com.example.petup.repositories;

import com.example.petup.entities.PhieuNhap;
import com.example.petup.enums.TrangThaiPhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PhieuNhapRepository extends JpaRepository<PhieuNhap, UUID>, JpaSpecificationExecutor<PhieuNhap>, PhieuNhapRepositoryCustom {
    List<PhieuNhap> findByNhanVienId(UUID nhanVienId);
    List<PhieuNhap> findByTrangThai(TrangThaiPhieuNhap trangThai);
    List<PhieuNhap> findByNhaCungCapId(UUID nhaCungCapId);
    boolean existsByNhaCungCapId(UUID nhaCungCapId);
    long countByNhaCungCapId(UUID nhaCungCapId);
}
