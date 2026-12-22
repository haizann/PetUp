-- Xóa cột dư thừa nguoi_xac_nhan_id khỏi bảng bao_cao
-- Lý do: người nhận xét/xác nhận báo cáo đã được lưu ở danh_gia_bao_cao.nguoi_nhan_xet_id

-- 1. Xóa khóa ngoại trên bao_cao.nguoi_xac_nhan_id (nếu tồn tại)
SET @fk_name := (
    SELECT CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'bao_cao'
      AND COLUMN_NAME = 'nguoi_xac_nhan_id'
      AND REFERENCED_TABLE_NAME IS NOT NULL
    LIMIT 1
);
SET @drop_fk_sql := IF(
    @fk_name IS NOT NULL,
    CONCAT('ALTER TABLE bao_cao DROP FOREIGN KEY `', @fk_name, '`'),
    'SELECT 1'
);
PREPARE stmt_drop_fk FROM @drop_fk_sql;
EXECUTE stmt_drop_fk;
DEALLOCATE PREPARE stmt_drop_fk;

-- 2. Xóa cột nguoi_xac_nhan_id khỏi bảng bao_cao (nếu tồn tại)
SET @drop_col_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'bao_cao'
              AND COLUMN_NAME = 'nguoi_xac_nhan_id'
        ),
        'ALTER TABLE bao_cao DROP COLUMN nguoi_xac_nhan_id',
        'SELECT 1'
    )
);
PREPARE stmt_drop_col FROM @drop_col_sql;
EXECUTE stmt_drop_col;
DEALLOCATE PREPARE stmt_drop_col;
