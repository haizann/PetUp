-- Migration: Thay the truong 'tuoi' bang 'nhom_tuoi' trong bang thu_cung
-- Va dam bao loai_nhan_nuoi, thoi_gian_nhan_nuoi da duoc go bo khoi ho_so_nhan_nuoi

DELIMITER $$

CREATE PROCEDURE MigrateTuoiToNhomTuoi()
BEGIN
    -- 1. Kiem tra va them cot nhom_tuoi neu chua ton tai
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'thu_cung' 
          AND COLUMN_NAME = 'nhom_tuoi'
    ) THEN
        ALTER TABLE thu_cung ADD COLUMN nhom_tuoi VARCHAR(20) NULL;
    END IF;

    -- 2. Xoa cot tuoi neu con ton tai
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'thu_cung' 
          AND COLUMN_NAME = 'tuoi'
    ) THEN
        ALTER TABLE thu_cung DROP COLUMN tuoi;
    END IF;

    -- 3. Dam bao loai_nhan_nuoi va thoi_gian_nhan_nuoi da duoc go bo khoi ho_so_nhan_nuoi
    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'ho_so_nhan_nuoi' 
          AND COLUMN_NAME = 'loai_nhan_nuoi'
    ) THEN
        ALTER TABLE ho_so_nhan_nuoi DROP COLUMN loai_nhan_nuoi;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'ho_so_nhan_nuoi' 
          AND COLUMN_NAME = 'thoi_gian_nhan_nuoi'
    ) THEN
        ALTER TABLE ho_so_nhan_nuoi DROP COLUMN thoi_gian_nhan_nuoi;
    END IF;
END$$

DELIMITER ;

CALL MigrateTuoiToNhomTuoi();
DROP PROCEDURE IF EXISTS MigrateTuoiToNhomTuoi;

