package com.example.petup.repositories;

import com.example.petup.entities.SanPham;
import com.example.petup.enums.TrangThaiSanPham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SanPhamRepository extends JpaRepository<SanPham, UUID>, JpaSpecificationExecutor<SanPham>, SanPhamRepositoryCustom {
    List<SanPham> findByTrangThai(TrangThaiSanPham trangThai);
    List<SanPham> findByDanhMucId(UUID danhMucId);
    List<SanPham> findByNgayXoaIsNull();
    List<SanPham> findByTenSanPhamContainingIgnoreCase(String keyword);
}
