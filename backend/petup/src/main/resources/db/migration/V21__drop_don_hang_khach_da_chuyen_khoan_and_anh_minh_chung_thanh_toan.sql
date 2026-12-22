-- Xóa 2 cột không còn sử dụng khach_da_chuyen_khoan và anh_minh_chung_thanh_toan khỏi bảng don_hang

SET @drop_col1_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'don_hang'
              AND COLUMN_NAME = 'khach_da_chuyen_khoan'
        ),
        'ALTER TABLE don_hang DROP COLUMN khach_da_chuyen_khoan',
        'SELECT 1'
    )
);
PREPARE stmt_drop_khach_ck FROM @drop_col1_sql;
EXECUTE stmt_drop_khach_ck;
DEALLOCATE PREPARE stmt_drop_khach_ck;

SET @drop_col2_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'don_hang'
              AND COLUMN_NAME = 'anh_minh_chung_thanh_toan'
        ),
        'ALTER TABLE don_hang DROP COLUMN anh_minh_chung_thanh_toan',
        'SELECT 1'
    )
);
PREPARE stmt_drop_anh_tt FROM @drop_col2_sql;
EXECUTE stmt_drop_anh_tt;
DEALLOCATE PREPARE stmt_drop_anh_tt;
