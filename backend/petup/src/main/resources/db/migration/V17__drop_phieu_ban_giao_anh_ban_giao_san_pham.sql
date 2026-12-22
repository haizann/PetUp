-- Xóa cột thừa anh_ban_giao_san_pham khỏi bảng phieu_ban_giao
SET @drop_col_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'phieu_ban_giao'
              AND COLUMN_NAME = 'anh_ban_giao_san_pham'
        ),
        'ALTER TABLE phieu_ban_giao DROP COLUMN anh_ban_giao_san_pham',
        'SELECT 1'
    )
);
PREPARE stmt_drop_anh_ban_giao_sp FROM @drop_col_sql;
EXECUTE stmt_drop_anh_ban_giao_sp;
DEALLOCATE PREPARE stmt_drop_anh_ban_giao_sp;
