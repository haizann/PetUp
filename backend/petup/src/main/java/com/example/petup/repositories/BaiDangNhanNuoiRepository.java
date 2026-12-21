package com.example.petup.repositories;

import com.example.petup.entities.BaiDangNhanNuoi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface BaiDangNhanNuoiRepository extends JpaRepository<BaiDangNhanNuoi, UUID>, JpaSpecificationExecutor<BaiDangNhanNuoi> {
    List<BaiDangNhanNuoi> findByNguoiDangId(UUID nguoiDangId);
    List<BaiDangNhanNuoi> findByThuCungId(UUID thuCungId);
    List<BaiDangNhanNuoi> findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(UUID thuCungId);
    List<BaiDangNhanNuoi> findByThuCungIdAndTrangThaiAndNgayXoaIsNull(UUID thuCungId, Boolean trangThai);
    List<BaiDangNhanNuoi> findByTrangThai(Boolean trangThai);
    List<BaiDangNhanNuoi> findByNgayXoaIsNull();
}
