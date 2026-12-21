-- Thêm cột đối tượng tiêm phòng (CHO, MEO, CA_HAI) cho bảng vac_xin (tương thích MySQL 8.0)
SET @add_doi_tuong_col := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'vac_xin'
              AND COLUMN_NAME = 'doi_tuong'
        ),
        'SELECT 1',
        'ALTER TABLE vac_xin ADD COLUMN doi_tuong VARCHAR(20) NOT NULL DEFAULT ''CA_HAI'' AFTER ten_vac_xin'
    )
);
PREPARE stmt_add_doi_tuong FROM @add_doi_tuong_col;
EXECUTE stmt_add_doi_tuong;
DEALLOCATE PREPARE stmt_add_doi_tuong;

-- Phân loại dữ liệu vắc xin hiện có
UPDATE vac_xin
SET doi_tuong = CASE
    WHEN (LOWER(CONCAT(COALESCE(ten_vac_xin, ''), ' ', COALESCE(cong_dung, ''))) LIKE '%chó%'
       OR LOWER(CONCAT(COALESCE(ten_vac_xin, ''), ' ', COALESCE(cong_dung, ''))) LIKE '%cho%')
     AND (LOWER(CONCAT(COALESCE(ten_vac_xin, ''), ' ', COALESCE(cong_dung, ''))) LIKE '%mèo%'
       OR LOWER(CONCAT(COALESCE(ten_vac_xin, ''), ' ', COALESCE(cong_dung, ''))) LIKE '%meo%')
        THEN 'CA_HAI'
    WHEN LOWER(COALESCE(ten_vac_xin, '')) LIKE '%dại%'
      OR LOWER(COALESCE(ten_vac_xin, '')) LIKE '%rabis%'
        THEN 'CA_HAI'
    WHEN LOWER(CONCAT(COALESCE(ten_vac_xin, ''), ' ', COALESCE(cong_dung, ''))) LIKE '%mèo%'
      OR LOWER(COALESCE(ten_vac_xin, '')) LIKE '%felo%'
      OR LOWER(COALESCE(ten_vac_xin, '')) LIKE '%purevax%'
        THEN 'MEO'
    WHEN LOWER(CONCAT(COALESCE(ten_vac_xin, ''), ' ', COALESCE(cong_dung, ''))) LIKE '%chó%'
      OR LOWER(COALESCE(ten_vac_xin, '')) LIKE '%vanguard%'
      OR LOWER(COALESCE(ten_vac_xin, '')) LIKE '%eurican%'
      OR LOWER(COALESCE(ten_vac_xin, '')) LIKE '%nobivac kc%'
        THEN 'CHO'
    ELSE 'CA_HAI'
END;
