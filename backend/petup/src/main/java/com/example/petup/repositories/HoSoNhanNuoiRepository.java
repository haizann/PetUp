package com.example.petup.repositories;

import com.example.petup.entities.HoSoNhanNuoi;
import com.example.petup.enums.TrangThaiNhanNuoi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface HoSoNhanNuoiRepository extends JpaRepository<HoSoNhanNuoi, UUID>, JpaSpecificationExecutor<HoSoNhanNuoi> {
    List<HoSoNhanNuoi> findByNguoiDungId(UUID nguoiDungId);
    List<HoSoNhanNuoi> findByTrangThai(TrangThaiNhanNuoi trangThai);
    List<HoSoNhanNuoi> findByBaiDangId(UUID baiDangId);
    List<HoSoNhanNuoi> findByThuCungId(UUID thuCungId);
    List<HoSoNhanNuoi> findByBaiDangThuCungId(UUID thuCungId);
    List<HoSoNhanNuoi> findByNguoiDuyetId(UUID nguoiDuyetId);
    List<HoSoNhanNuoi> findByNguoiDungIdAndBaiDangIdAndTrangThaiIn(UUID nguoiDungId, UUID baiDangId, List<TrangThaiNhanNuoi> trangThais);
    List<HoSoNhanNuoi> findByBaiDangIdAndTrangThaiIn(UUID baiDangId, List<TrangThaiNhanNuoi> trangThais);
    boolean existsByNguoiDungIdAndThuCungId(UUID nguoiDungId, UUID thuCungId);
    boolean existsByNguoiDungIdAndBaiDangThuCungId(UUID nguoiDungId, UUID thuCungId);
    boolean existsByNguoiDungIdAndThuCungIdAndTrangThaiIn(UUID nguoiDungId, UUID thuCungId, List<TrangThaiNhanNuoi> trangThais);
    boolean existsByNguoiDungIdAndBaiDangThuCungIdAndTrangThaiIn(UUID nguoiDungId, UUID thuCungId, List<TrangThaiNhanNuoi> trangThais);
    Optional<HoSoNhanNuoi> findFirstByNguoiDungIdAndThuCungId(UUID nguoiDungId, UUID thuCungId);
}
