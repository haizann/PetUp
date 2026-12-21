package com.example.petup.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Tự động đồng bộ kiểu cột don_hang.trang_thai sang VARCHAR(30) và gỡ CHECK/ENUM cũ
 * để tương thích khi bổ sung giá trị enum mới (TrangThaiDonHang.CHO_GIAO).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSchemaSyncRunner implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try {
            List<String> checkConstraints = jdbcTemplate.queryForList(
                    "SELECT cc.CONSTRAINT_NAME FROM information_schema.CHECK_CONSTRAINTS cc " +
                            "JOIN information_schema.TABLE_CONSTRAINTS tc " +
                            "ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME " +
                            "WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'don_hang' " +
                            "AND cc.CHECK_CLAUSE LIKE '%trang_thai%'",
                    String.class);
            for (String constraintName : checkConstraints) {
                log.info("Dropping outdated CHECK constraint {} on don_hang.trang_thai...", constraintName);
                jdbcTemplate.execute("ALTER TABLE don_hang DROP CHECK `" + constraintName + "`");
            }
        } catch (Exception ex) {
            log.debug("Skipped don_hang CHECK constraint cleanup: {}", ex.getMessage());
        }

        try {
            String dataType = jdbcTemplate.queryForObject(
                    "SELECT DATA_TYPE FROM information_schema.COLUMNS " +
                            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'trang_thai'",
                    String.class);
            if (dataType != null && !"varchar".equalsIgnoreCase(dataType)) {
                log.info("Migrating don_hang.trang_thai from {} to VARCHAR(30) to support CHO_GIAO...", dataType);
                jdbcTemplate.execute("ALTER TABLE don_hang MODIFY COLUMN trang_thai VARCHAR(30)");
                log.info("Successfully migrated don_hang.trang_thai to VARCHAR(30).");
            }
        } catch (Exception ex) {
            log.warn("Skipped don_hang.trang_thai schema check: {}", ex.getMessage());
        }
    }
}
