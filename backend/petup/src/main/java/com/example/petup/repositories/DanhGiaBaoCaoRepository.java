package com.example.petup.repositories;

import com.example.petup.entities.DanhGiaBaoCao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DanhGiaBaoCaoRepository extends JpaRepository<DanhGiaBaoCao, UUID> {
    List<DanhGiaBaoCao> findByBaoCaoId(UUID baoCaoId);
    List<DanhGiaBaoCao> findByNguoiNhanXetId(UUID nguoiNhanXetId);
}
