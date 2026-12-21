-- Migration V7:
-- 1. Chuyen cot bao_cao.tinh_trang_suc_khoe sang enum VARCHAR(30) gom 2 trang thai: BINH_THUONG, DA_MAT
-- 2. Bo sung 2 cot ngay_thu_cung_mat (DATE) va nguyen_nhan_mat (TEXT) cho truong hop DA_MAT
-- 3. Tao bang hinh_anh_bao_cao ho tro luu nhieu anh minh chung cho moi bao cao va dong bo anh cu

DELIMITER $$

DROP PROCEDURE IF EXISTS MigrateBaoCaoHealthEnumAndMultiImages$$

CREATE PROCEDURE MigrateBaoCaoHealthEnumAndMultiImages()
BEGIN
    -- 1. Them cot ngay_thu_cung_mat va nguyen_nhan_mat neu chua ton tai
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'ngay_thu_cung_mat'
    ) THEN
        ALTER TABLE bao_cao ADD COLUMN ngay_thu_cung_mat DATE NULL AFTER tinh_trang_suc_khoe;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bao_cao' AND COLUMN_NAME = 'nguyen_nhan_mat'
    ) THEN
        ALTER TABLE bao_cao ADD COLUMN nguyen_nhan_mat TEXT NULL AFTER ngay_thu_cung_mat;
    END IF;

    -- 2. Bao toan mo ta cu vao noi_dung_cham_soc (neu trong) va chuan hoa tinh_trang_suc_khoe ve BINH_THUONG / DA_MAT
    UPDATE bao_cao
    SET noi_dung_cham_soc = tinh_trang_suc_khoe
    WHERE tinh_trang_suc_khoe IS NOT NULL
      AND TRIM(tinh_trang_suc_khoe) <> ''
      AND tinh_trang_suc_khoe NOT IN ('BINH_THUONG', 'DA_MAT')
      AND (noi_dung_cham_soc IS NULL OR TRIM(noi_dung_cham_soc) = '');

    UPDATE bao_cao
    SET tinh_trang_suc_khoe = NULL
    WHERE tinh_trang_suc_khoe IS NOT NULL AND TRIM(tinh_trang_suc_khoe) = '';

    UPDATE bao_cao
    SET tinh_trang_suc_khoe = 'DA_MAT'
    WHERE tinh_trang_suc_khoe IS NOT NULL
      AND tinh_trang_suc_khoe NOT IN ('BINH_THUONG', 'DA_MAT')
      AND (
          LOWER(tinh_trang_suc_khoe) LIKE '%mất%'
          OR LOWER(tinh_trang_suc_khoe) LIKE '%da_mat%'
          OR LOWER(tinh_trang_suc_khoe) LIKE '%chết%'
      );

    UPDATE bao_cao
    SET tinh_trang_suc_khoe = 'BINH_THUONG'
    WHERE tinh_trang_suc_khoe IS NOT NULL
      AND tinh_trang_suc_khoe NOT IN ('BINH_THUONG', 'DA_MAT');

    ALTER TABLE bao_cao MODIFY COLUMN tinh_trang_suc_khoe VARCHAR(30) NULL;

    -- 3. Tao bang hinh_anh_bao_cao neu chua ton tai (cung kieu UUID voi bao_cao.id)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hinh_anh_bao_cao'
    ) THEN
        CREATE TABLE hinh_anh_bao_cao (
            id BINARY(16) NOT NULL,
            bao_cao_id BINARY(16) NOT NULL,
            duong_dan_anh TEXT NOT NULL,
            thu_tu INT NULL,
            PRIMARY KEY (id),
            KEY idx_hinh_anh_bao_cao_bao_cao_id (bao_cao_id),
            CONSTRAINT fk_hinh_anh_bao_cao_bao_cao
                FOREIGN KEY (bao_cao_id) REFERENCES bao_cao (id) ON DELETE CASCADE
        );
    END IF;

    -- 4. Dong bo an toan cac anh bao cao cu vao bang hinh_anh_bao_cao
    INSERT INTO hinh_anh_bao_cao (id, bao_cao_id, duong_dan_anh, thu_tu)
    SELECT UUID_TO_BIN(UUID()), bc.id, bc.hinh_anh, 1
    FROM bao_cao bc
    WHERE bc.hinh_anh IS NOT NULL
      AND TRIM(bc.hinh_anh) <> ''
      AND NOT EXISTS (
          SELECT 1 FROM hinh_anh_bao_cao habc WHERE habc.bao_cao_id = bc.id
      );
END$$

DELIMITER ;

CALL MigrateBaoCaoHealthEnumAndMultiImages();
DROP PROCEDURE IF EXISTS MigrateBaoCaoHealthEnumAndMultiImages;
