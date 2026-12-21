-- Migration V6: Khong luu trang_thai phu thuoc thoi gian trong bang bao_cao
-- 1. Dam bao cot ngay_nop ton tai va sao chep an toan toan bo du lieu tu ngay_bao_cao (neu co)
-- 2. Bao toan lich su cac bao cao cu da nop (trang_thai = 'DA_NOP' hoac da co noi dung/anh) truoc khi xoa cot trang_thai
-- 3. Xoa cot trang_thai va cot ngay_bao_cao cu khoi bang bao_cao

DELIMITER $$

DROP PROCEDURE IF EXISTS MigrateBaoCaoDynamicStatus$$

CREATE PROCEDURE MigrateBaoCaoDynamicStatus()
BEGIN
    -- 1. Them cot ngay_nop neu chua co
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'ngay_nop'
    ) THEN
        ALTER TABLE bao_cao ADD COLUMN ngay_nop DATETIME NULL AFTER han_bao_cao;
    END IF;

    -- 2. Sao chep du lieu tu ngay_bao_cao -> ngay_nop neu cot ngay_bao_cao con ton tai
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'ngay_bao_cao'
    ) THEN
        UPDATE bao_cao
        SET ngay_nop = ngay_bao_cao
        WHERE ngay_nop IS NULL AND ngay_bao_cao IS NOT NULL;
    END IF;

    -- 3. Backfill an toan cho cac ban ghi cu da nop nhung thieu ngay_nop truoc khi xoa cot trang_thai
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'trang_thai'
    ) THEN
        UPDATE bao_cao
        SET ngay_nop = COALESCE(han_bao_cao, NOW())
        WHERE ngay_nop IS NULL
          AND (
              trang_thai = 'DA_NOP'
              OR (tinh_trang_suc_khoe IS NOT NULL AND TRIM(tinh_trang_suc_khoe) <> '')
              OR (noi_dung_cham_soc IS NOT NULL AND TRIM(noi_dung_cham_soc) <> '')
              OR (hinh_anh IS NOT NULL AND TRIM(hinh_anh) <> '')
          );

        ALTER TABLE bao_cao DROP COLUMN trang_thai;
    ELSE
        -- Truong hop trang_thai da xoa nhung con ban ghi cu co noi dung chua co ngay_nop
        UPDATE bao_cao
        SET ngay_nop = COALESCE(han_bao_cao, NOW())
        WHERE ngay_nop IS NULL
          AND (
              (tinh_trang_suc_khoe IS NOT NULL AND TRIM(tinh_trang_suc_khoe) <> '')
              OR (noi_dung_cham_soc IS NOT NULL AND TRIM(noi_dung_cham_soc) <> '')
              OR (hinh_anh IS NOT NULL AND TRIM(hinh_anh) <> '')
          );
    END IF;

    -- 4. Xoa cot ngay_bao_cao cu sau khi da di chuyen du lieu sang ngay_nop
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'ngay_bao_cao'
    ) THEN
        ALTER TABLE bao_cao DROP COLUMN ngay_bao_cao;
    END IF;
END$$

DELIMITER ;

CALL MigrateBaoCaoDynamicStatus();
DROP PROCEDURE IF EXISTS MigrateBaoCaoDynamicStatus;
