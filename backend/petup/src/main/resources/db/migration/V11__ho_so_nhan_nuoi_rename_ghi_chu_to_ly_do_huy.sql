-- Đổi tên cột ghi_chu thành ly_do_huy trong bảng ho_so_nhan_nuoi (tương thích MySQL 8.0)
SET @has_ghi_chu := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ho_so_nhan_nuoi'
      AND COLUMN_NAME = 'ghi_chu'
);

SET @has_ly_do_huy := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ho_so_nhan_nuoi'
      AND COLUMN_NAME = 'ly_do_huy'
);

SET @rename_sql := IF(
    @has_ghi_chu > 0 AND @has_ly_do_huy = 0,
    'ALTER TABLE ho_so_nhan_nuoi CHANGE COLUMN ghi_chu ly_do_huy TEXT NULL',
    IF(
        @has_ghi_chu = 0 AND @has_ly_do_huy = 0,
        'ALTER TABLE ho_so_nhan_nuoi ADD COLUMN ly_do_huy TEXT NULL',
        'SELECT 1'
    )
);
PREPARE stmt_rename_ly_do_huy FROM @rename_sql;
EXECUTE stmt_rename_ly_do_huy;
DEALLOCATE PREPARE stmt_rename_ly_do_huy;

SET @copy_and_drop_sql := IF(
    @has_ghi_chu > 0 AND @has_ly_do_huy > 0,
    'UPDATE ho_so_nhan_nuoi SET ly_do_huy = COALESCE(ly_do_huy, ghi_chu)',
    'SELECT 1'
);
PREPARE stmt_copy_ly_do_huy FROM @copy_and_drop_sql;
EXECUTE stmt_copy_ly_do_huy;
DEALLOCATE PREPARE stmt_copy_ly_do_huy;

SET @drop_old_sql := IF(
    @has_ghi_chu > 0 AND @has_ly_do_huy > 0,
    'ALTER TABLE ho_so_nhan_nuoi DROP COLUMN ghi_chu',
    'SELECT 1'
);
PREPARE stmt_drop_ghi_chu FROM @drop_old_sql;
EXECUTE stmt_drop_ghi_chu;
DEALLOCATE PREPARE stmt_drop_ghi_chu;
