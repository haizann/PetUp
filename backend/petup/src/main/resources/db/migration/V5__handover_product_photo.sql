-- Migration: Bo sung cot anh_ban_giao_san_pham cho phieu_ban_giao, anh_minh_chung_giao_hang cho don_hang
-- va chuyen don_hang.trang_thai sang VARCHAR(30) de ho tro gia tri CHO_GIAO

DELIMITER $$

CREATE PROCEDURE MigrateHandoverProductPhoto()
BEGIN
    ALTER TABLE don_hang MODIFY COLUMN trang_thai VARCHAR(30);

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'phieu_ban_giao' AND COLUMN_NAME = 'anh_ban_giao_san_pham'
    ) THEN
        ALTER TABLE phieu_ban_giao ADD COLUMN anh_ban_giao_san_pham VARCHAR(500) NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'anh_minh_chung_giao_hang'
    ) THEN
        ALTER TABLE don_hang ADD COLUMN anh_minh_chung_giao_hang VARCHAR(500) NULL;
    END IF;
END$$

DELIMITER ;

CALL MigrateHandoverProductPhoto();
DROP PROCEDURE IF EXISTS MigrateHandoverProductPhoto;
