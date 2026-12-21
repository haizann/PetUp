package com.example.petup.repositories;

import com.example.petup.entities.TokenBiThuHoi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface TokenBiThuHoiRepository extends JpaRepository<TokenBiThuHoi, UUID> {
    boolean existsByTokenHash(String tokenHash);
    List<TokenBiThuHoi> findByHetHanLucAfter(LocalDateTime time);
    void deleteByHetHanLucBefore(LocalDateTime time);
}
