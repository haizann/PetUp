package com.example.petup.services;

import com.example.petup.entities.TokenBiThuHoi;
import com.example.petup.repositories.TokenBiThuHoiRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class TokenRevocationService {

    private final TokenBiThuHoiRepository repository;
    private final Map<String, Instant> memoryCache = new ConcurrentHashMap<>();
    private volatile boolean cacheLoaded = false;

    /**
     * Nạp sẵn toàn bộ token đã thu hồi còn hạn vào RAM khi ứng dụng khởi động,
     * giúp việc kiểm tra isRevoked() trên mỗi request chạy trong O(1) mà không cần truy vấn DB.
     */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void preloadRevokedTokens() {
        try {
            LocalDateTime now = LocalDateTime.now();
            repository.deleteByHetHanLucBefore(now);
            List<TokenBiThuHoi> activeTokens = repository.findByHetHanLucAfter(now);
            ZoneId zone = ZoneId.systemDefault();
            for (TokenBiThuHoi item : activeTokens) {
                if (item.getTokenHash() != null && item.getHetHanLuc() != null) {
                    memoryCache.put(item.getTokenHash(), item.getHetHanLuc().atZone(zone).toInstant());
                }
            }
            cacheLoaded = true;
            log.info("Đã nạp {} token bị thu hồi vào bộ nhớ đệm", memoryCache.size());
        } catch (Exception ex) {
            log.warn("Không thể nạp sẵn danh sách token bị thu hồi: {}", ex.getMessage());
        }
    }

    @Transactional
    public void revokeToken(String rawToken, Date expirationDate) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        String tokenHash = sha256Hex(rawToken);
        Instant expInstant = expirationDate != null
                ? expirationDate.toInstant()
                : Instant.now().plusSeconds(86400);

        memoryCache.put(tokenHash, expInstant);

        if (!repository.existsByTokenHash(tokenHash)) {
            LocalDateTime expiresAt = LocalDateTime.ofInstant(expInstant, ZoneId.systemDefault());
            repository.save(TokenBiThuHoi.builder()
                    .tokenHash(tokenHash)
                    .hetHanLuc(expiresAt)
                    .ngayTao(LocalDateTime.now())
                    .build());
        }

        cleanupExpiredMemoryEntries();
    }

    public boolean isRevoked(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return false;
        }
        String tokenHash = sha256Hex(rawToken);
        Instant cachedExp = memoryCache.get(tokenHash);
        if (cachedExp != null) {
            if (cachedExp.isAfter(Instant.now())) {
                return true;
            }
            memoryCache.remove(tokenHash);
            return false;
        }
        // Nếu đã nạp cache lúc khởi động thì không cần truy vấn DB lặp lại trên mọi request
        if (cacheLoaded) {
            return false;
        }
        boolean revokedInDb = repository.existsByTokenHash(tokenHash);
        if (revokedInDb) {
            memoryCache.put(tokenHash, Instant.now().plusSeconds(3600));
        }
        return revokedInDb;
    }

    private void cleanupExpiredMemoryEntries() {
        Instant now = Instant.now();
        memoryCache.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    }

    private String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}
