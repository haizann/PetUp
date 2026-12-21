package com.example.petup.repositories;

import com.example.petup.entities.NhaCungCap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface NhaCungCapRepository
        extends JpaRepository<NhaCungCap, UUID>, JpaSpecificationExecutor<NhaCungCap> {

    List<NhaCungCap> findAllByOrderByTenNhaCungCapAsc();

    List<NhaCungCap> findByTrangThaiOrderByTenNhaCungCapAsc(Boolean trangThai);

    Optional<NhaCungCap> findFirstByTenNhaCungCapIgnoreCase(String tenNhaCungCap);

    boolean existsByTenNhaCungCapIgnoreCase(String tenNhaCungCap);

    boolean existsByTenNhaCungCapIgnoreCaseAndIdNot(String tenNhaCungCap, UUID id);
}
