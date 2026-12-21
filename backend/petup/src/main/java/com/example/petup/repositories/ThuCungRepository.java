package com.example.petup.repositories;

import com.example.petup.entities.ThuCung;
import com.example.petup.enums.TrangThaiThuCung;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ThuCungRepository extends JpaRepository<ThuCung, UUID>, JpaSpecificationExecutor<ThuCung> {
    List<ThuCung> findByTrangThai(TrangThaiThuCung trangThai);
    List<ThuCung> findByNgayXoaIsNull();
    List<ThuCung> findByLoai(String loai);
    List<ThuCung> findByTrangThaiInAndNgayXoaIsNull(java.util.Collection<TrangThaiThuCung> trangThais);
    long countByTrangThaiAndNgayXoaIsNull(TrangThaiThuCung trangThai);
    long countByTrangThaiInAndNgayXoaIsNull(java.util.Collection<TrangThaiThuCung> trangThais);

    @org.springframework.data.jpa.repository.Query(
            "SELECT COUNT(DISTINCT t.id) FROM ThuCung t " +
            "JOIN t.baiDangNhanNuois b " +
            "WHERE t.ngayXoa IS NULL " +
            "AND t.trangThai = com.example.petup.enums.TrangThaiThuCung.DANG_CHO_NHAN_NUOI " +
            "AND b.ngayXoa IS NULL " +
            "AND b.trangThai = true")
    long countDangTimChuCoBaiDangHienThi();

    @org.springframework.data.jpa.repository.Query(
            "SELECT DISTINCT t FROM ThuCung t " +
            "JOIN t.baiDangNhanNuois b " +
            "WHERE t.ngayXoa IS NULL " +
            "AND t.trangThai = com.example.petup.enums.TrangThaiThuCung.DANG_CHO_NHAN_NUOI " +
            "AND b.ngayXoa IS NULL " +
            "AND b.trangThai = true " +
            "ORDER BY t.ngayTao DESC")
    List<ThuCung> findDangTimChuCoBaiDangHienThi();

    @org.springframework.data.jpa.repository.Query("SELECT DISTINCT t.loai FROM ThuCung t WHERE t.ngayXoa IS NULL AND t.loai IS NOT NULL AND TRIM(t.loai) != '' ORDER BY t.loai")
    List<String> findDistinctLoai();

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.transaction.annotation.Transactional
    @org.springframework.data.jpa.repository.Query("UPDATE ThuCung t SET t.nguonTiepNhan = 'TRUNG_TAM_CUU_TRO' WHERE t.nguonTiepNhan IS NULL OR t.nguonTiepNhan <> 'TRUNG_TAM_CUU_TRO'")
    void chuanHoaNguonTiepNhan();
}
