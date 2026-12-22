-- Xóa cột thừa thong_tin_chu_cu khỏi bảng thu_cung (không còn sử dụng)
SET @drop_col_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'thu_cung'
              AND COLUMN_NAME = 'thong_tin_chu_cu'
        ),
        'ALTER TABLE thu_cung DROP COLUMN thong_tin_chu_cu',
        'SELECT 1'
    )
);
PREPARE stmt_drop_thong_tin_chu_cu FROM @drop_col_sql;
EXECUTE stmt_drop_thong_tin_chu_cu;
DEALLOCATE PREPARE stmt_drop_thong_tin_chu_cu;
