-- Migration V8:
-- Bo sung da_khoa, ngay_xac_nhan, nguoi_xac_nhan_id cho bang bao_cao
-- Xoa bo 2 cot thua trang_thai_xac_nhan va ly_do_yeu_cau_minh_chung (neu ton tai)

DELIMITER $$

DROP PROCEDURE IF EXISTS MigrateBaoCaoVerificationAndLock$$

CREATE PROCEDURE MigrateBaoCaoVerificationAndLock()
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'da_khoa'
    ) THEN
        ALTER TABLE bao_cao ADD COLUMN da_khoa TINYINT(1) NOT NULL DEFAULT 0;
    ELSE
        UPDATE bao_cao SET da_khoa = 0 WHERE da_khoa IS NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'ngay_xac_nhan'
    ) THEN
        ALTER TABLE bao_cao ADD COLUMN ngay_xac_nhan DATETIME NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'nguoi_xac_nhan_id'
    ) THEN
        ALTER TABLE bao_cao ADD COLUMN nguoi_xac_nhan_id BINARY(16) NULL;
    END IF;

    -- Backfill ngay_xac_nhan tu danh_gia_bao_cao cho cac bao cao cu da duoc danh gia
    IF EXISTS (
        SELECT 1 FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'danh_gia_bao_cao'
    ) THEN
        UPDATE bao_cao bc
        SET bc.ngay_xac_nhan = COALESCE(
            (SELECT MAX(dg.ngay_danh_gia) FROM danh_gia_bao_cao dg WHERE dg.bao_cao_id = bc.id),
            bc.ngay_nop,
            NOW()
        )
        WHERE bc.ngay_nop IS NOT NULL
          AND bc.ngay_xac_nhan IS NULL
          AND EXISTS (SELECT 1 FROM danh_gia_bao_cao dg WHERE dg.bao_cao_id = bc.id);
    END IF;

    -- Bao toan moc ngay_xac_nhan neu truoc do da tung co trang_thai_xac_nhan = 'DA_XAC_NHAN', sau do xoa cot
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'trang_thai_xac_nhan'
    ) THEN
        UPDATE bao_cao
        SET ngay_xac_nhan = COALESCE(ngay_nop, NOW())
        WHERE trang_thai_xac_nhan = 'DA_XAC_NHAN'
          AND ngay_xac_nhan IS NULL;

        ALTER TABLE bao_cao DROP COLUMN trang_thai_xac_nhan;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'ly_do_yeu_cau_minh_chung'
    ) THEN
        ALTER TABLE bao_cao DROP COLUMN ly_do_yeu_cau_minh_chung;
    END IF;

    -- Chuyen toan bo anh cu (neu con) tu bao_cao.hinh_anh sang hinh_anh_bao_cao roi xoa cot bao_cao.hinh_anh
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'hinh_anh'
    ) THEN
        IF EXISTS (
            SELECT 1 FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hinh_anh_bao_cao'
        ) THEN
            INSERT INTO hinh_anh_bao_cao (id, bao_cao_id, duong_dan_anh, thu_tu)
            SELECT UUID_TO_BIN(UUID()), bc.id, bc.hinh_anh, 1
            FROM bao_cao bc
            WHERE bc.hinh_anh IS NOT NULL
              AND TRIM(bc.hinh_anh) <> ''
              AND NOT EXISTS (
                  SELECT 1 FROM hinh_anh_bao_cao habc WHERE habc.bao_cao_id = bc.id
              );
        END IF;

        ALTER TABLE bao_cao DROP COLUMN hinh_anh;
    END IF;
END$$

DELIMITER ;

CALL MigrateBaoCaoVerificationAndLock();
DROP PROCEDURE IF EXISTS MigrateBaoCaoVerificationAndLock;
