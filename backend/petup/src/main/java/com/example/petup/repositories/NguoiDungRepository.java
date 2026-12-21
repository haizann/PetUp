package com.example.petup.repositories;

import com.example.petup.entities.NguoiDung;
import com.example.petup.enums.VaiTro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

@Repository
public interface NguoiDungRepository extends JpaRepository<NguoiDung, UUID>, JpaSpecificationExecutor<NguoiDung> {
    Optional<NguoiDung> findByEmail(String email);
    Optional<NguoiDung> findByEmailIgnoreCase(String email);
    Optional<NguoiDung> findByTenDangNhap(String tenDangNhap);
    Optional<NguoiDung> findByTenDangNhapIgnoreCase(String tenDangNhap);
    Optional<NguoiDung> findByGoogleId(String googleId);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByTenDangNhap(String tenDangNhap);
    boolean existsByTenDangNhapIgnoreCase(String tenDangNhap);
    boolean existsByGoogleId(String googleId);
    List<NguoiDung> findByVaiTro(VaiTro vaiTro);
    List<NguoiDung> findByNgayXoaIsNull();
}
