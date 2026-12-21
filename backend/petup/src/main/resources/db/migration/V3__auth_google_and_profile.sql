-- Migration: Bo sung cac truong xac thuc Google OAuth 2.0, quan ly mat khau,
-- rang buoc UNIQUE cho nguoi_dung va bang token_bi_thu_hoi de thu hoi JWT khi dang xuat.

DELIMITER $$

CREATE PROCEDURE MigrateAuthGoogleAndProfile()
BEGIN
    -- 1. Bo sung cot google_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'google_id'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN google_id VARCHAR(255) NULL;
    END IF;

    -- 2. Bo sung cot google_email
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'google_email'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN google_email VARCHAR(255) NULL;
    END IF;

    -- 3. Bo sung cot nha_cung_cap_dang_nhap (LOCAL, GOOGLE, LOCAL_GOOGLE)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'nha_cung_cap_dang_nhap'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN nha_cung_cap_dang_nhap VARCHAR(30) DEFAULT 'LOCAL';
    END IF;

    -- 4. Bo sung cot co_mat_khau
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'co_mat_khau'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN co_mat_khau BIT(1) DEFAULT 1;
    END IF;

    -- 5. Bo sung cot token_version (vo hieu hoa token cu khi doi/khoi phuc mat khau)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'token_version'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN token_version INT DEFAULT 0;
    END IF;

    -- 6. Bo sung cot khoi phuc mat khau (luu hash OTP va thoi gian het han)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'ma_khoi_phuc_mat_khau'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN ma_khoi_phuc_mat_khau VARCHAR(255) NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND COLUMN_NAME = 'han_khoi_phuc_mat_khau'
    ) THEN
        ALTER TABLE nguoi_dung ADD COLUMN han_khoi_phuc_mat_khau DATETIME(6) NULL;
    END IF;

    -- 7. Cho phep mat_khau NULL (doi voi tai khoan tao bang Google chua dat mat khau)
    ALTER TABLE nguoi_dung MODIFY COLUMN mat_khau VARCHAR(255) NULL;
    ALTER TABLE nguoi_dung MODIFY COLUMN anh_dai_dien VARCHAR(500) NULL;

    -- 8. Cap nhat du lieu mac dinh cho tai khoan cu
    UPDATE nguoi_dung
    SET nha_cung_cap_dang_nhap = COALESCE(nha_cung_cap_dang_nhap, 'LOCAL'),
        co_mat_khau = COALESCE(co_mat_khau, CASE WHEN mat_khau IS NOT NULL AND mat_khau <> '' THEN 1 ELSE 0 END),
        token_version = COALESCE(token_version, 0);

    -- 9. Rang buoc UNIQUE cho google_id, email, ten_dang_nhap
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND INDEX_NAME = 'uk_nguoi_dung_google_id'
    ) THEN
        ALTER TABLE nguoi_dung ADD CONSTRAINT uk_nguoi_dung_google_id UNIQUE (google_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND INDEX_NAME = 'uk_nguoi_dung_email'
    ) THEN
        ALTER TABLE nguoi_dung ADD CONSTRAINT uk_nguoi_dung_email UNIQUE (email);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'nguoi_dung'
          AND INDEX_NAME = 'uk_nguoi_dung_ten_dang_nhap'
    ) THEN
        ALTER TABLE nguoi_dung ADD CONSTRAINT uk_nguoi_dung_ten_dang_nhap UNIQUE (ten_dang_nhap);
    END IF;
END$$

DELIMITER ;

CALL MigrateAuthGoogleAndProfile();
DROP PROCEDURE IF EXISTS MigrateAuthGoogleAndProfile;

-- 10. Bang luu hash token da thu hoi khi dang xuat
CREATE TABLE IF NOT EXISTS token_bi_thu_hoi (
    id BINARY(16) NOT NULL PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL,
    het_han_luc DATETIME(6) NOT NULL,
    ngay_tao DATETIME(6) NOT NULL,
    CONSTRAINT idx_token_bi_thu_hoi_hash UNIQUE (token_hash),
    INDEX idx_token_bi_thu_hoi_het_han (het_han_luc)
);
