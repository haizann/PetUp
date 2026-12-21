package com.example.petup.repositories;

import com.example.petup.entities.DanhMucSanPham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DanhMucSanPhamRepository extends JpaRepository<DanhMucSanPham, UUID>, JpaSpecificationExecutor<DanhMucSanPham> {
    List<DanhMucSanPham> findByTrangThai(Boolean trangThai);
}
