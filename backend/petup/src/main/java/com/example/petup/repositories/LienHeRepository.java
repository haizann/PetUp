package com.example.petup.repositories;

import com.example.petup.entities.LienHe;
import com.example.petup.enums.TrangThaiLienHe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LienHeRepository extends JpaRepository<LienHe, UUID>, JpaSpecificationExecutor<LienHe> {
    List<LienHe> findAllByOrderByNgayGuiDesc();
    long countByTrangThai(TrangThaiLienHe trangThai);
}
