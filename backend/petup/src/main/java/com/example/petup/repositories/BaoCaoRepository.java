package com.example.petup.repositories;

import com.example.petup.entities.BaoCao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BaoCaoRepository extends JpaRepository<BaoCao, UUID>, JpaSpecificationExecutor<BaoCao> {
    List<BaoCao> findByHoSoNhanNuoiId(UUID hoSoNhanNuoiId);
    List<BaoCao> findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(UUID hoSoNhanNuoiId);
    Optional<BaoCao> findByHoSoNhanNuoiIdAndLanBaoCao(UUID hoSoNhanNuoiId, Integer lanBaoCao);
    List<BaoCao> findByHoSoNhanNuoiIdOrderByNgayNopDesc(UUID hoSoNhanNuoiId);
    List<BaoCao> findByHoSoNhanNuoiNguoiDungIdOrderByNgayNopDesc(UUID nguoiDungId);
    List<BaoCao> findByHoSoNhanNuoiNguoiDungId(UUID nguoiDungId);
}
