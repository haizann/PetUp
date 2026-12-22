-- Xóa cột trang_thai khỏi bảng don_ung_ho
SET @drop_col_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'don_ung_ho'
              AND COLUMN_NAME = 'trang_thai'
        ),
        'ALTER TABLE don_ung_ho DROP COLUMN trang_thai',
        'SELECT 1'
    )
);
PREPARE stmt_drop_don_ung_ho_trang_thai FROM @drop_col_sql;
EXECUTE stmt_drop_don_ung_ho_trang_thai;
DEALLOCATE PREPARE stmt_drop_don_ung_ho_trang_thai;
