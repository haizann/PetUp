package com.example.petup.repositories;

import com.example.petup.entities.CauHoiKhaoSat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CauHoiKhaoSatRepository extends JpaRepository<CauHoiKhaoSat, UUID>, JpaSpecificationExecutor<CauHoiKhaoSat> {
    List<CauHoiKhaoSat> findByTrangThaiOrderByThuTuAsc(Boolean trangThai);
    List<CauHoiKhaoSat> findByNgayXoaIsNullOrderByThuTuAsc();
}
