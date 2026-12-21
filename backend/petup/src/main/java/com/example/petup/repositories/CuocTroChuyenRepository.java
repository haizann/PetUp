package com.example.petup.repositories;

import com.example.petup.entities.CuocTroChuyen;
import com.example.petup.enums.TrangThaiTroChuyen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CuocTroChuyenRepository extends JpaRepository<CuocTroChuyen, UUID> {
    List<CuocTroChuyen> findByNguoiDungId(UUID nguoiDungId);
    List<CuocTroChuyen> findByNhanVienId(UUID nhanVienId);
    List<CuocTroChuyen> findByTrangThai(TrangThaiTroChuyen trangThai);
    List<CuocTroChuyen> findByNhanVienIsNull();
}
