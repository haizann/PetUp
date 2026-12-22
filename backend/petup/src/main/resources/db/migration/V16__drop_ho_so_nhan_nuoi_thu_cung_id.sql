-- Bỏ cột dư thừa thu_cung_id khỏi bảng ho_so_nhan_nuoi
-- Lý do: ho_so_nhan_nuoi liên kết tới bai_dang_nhan_nuoi (bai_dang_id),
-- và bai_dang_nhan_nuoi đã liên kết tới thu_cung (thu_cung_id).

-- 1. Tạo index mới (nguoi_dung_id, bai_dang_id) trước để giữ index hỗ trợ FK nguoi_dung_id
SET @add_new_idx_sql := (
    SELECT IF(
        NOT EXISTS(
            SELECT 1 FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'ho_so_nhan_nuoi'
              AND INDEX_NAME = 'idx_ho_so_nguoi_dung_bai_dang'
        ),
        'ALTER TABLE ho_so_nhan_nuoi ADD INDEX idx_ho_so_nguoi_dung_bai_dang (nguoi_dung_id, bai_dang_id)',
        'SELECT 1'
    )
);
PREPARE stmt_add_new_idx FROM @add_new_idx_sql;
EXECUTE stmt_add_new_idx;
DEALLOCATE PREPARE stmt_add_new_idx;

-- 2. Xóa khóa ngoại trên cột ho_so_nhan_nuoi.thu_cung_id (nếu tồn tại)
SET @fk_name := (
    SELECT CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ho_so_nhan_nuoi'
      AND COLUMN_NAME = 'thu_cung_id'
      AND REFERENCED_TABLE_NAME IS NOT NULL
    LIMIT 1
);
SET @drop_fk_sql := IF(
    @fk_name IS NOT NULL,
    CONCAT('ALTER TABLE ho_so_nhan_nuoi DROP FOREIGN KEY `', @fk_name, '`'),
    'SELECT 1'
);
PREPARE stmt_drop_fk FROM @drop_fk_sql;
EXECUTE stmt_drop_fk;
DEALLOCATE PREPARE stmt_drop_fk;

-- 3. Xóa index cũ idx_ho_so_nguoi_dung_thu_cung (nếu tồn tại)
SET @drop_old_idx_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'ho_so_nhan_nuoi'
              AND INDEX_NAME = 'idx_ho_so_nguoi_dung_thu_cung'
        ),
        'ALTER TABLE ho_so_nhan_nuoi DROP INDEX idx_ho_so_nguoi_dung_thu_cung',
        'SELECT 1'
    )
);
PREPARE stmt_drop_old_idx FROM @drop_old_idx_sql;
EXECUTE stmt_drop_old_idx;
DEALLOCATE PREPARE stmt_drop_old_idx;

-- 4. Xóa cột thu_cung_id khỏi ho_so_nhan_nuoi (nếu tồn tại)
SET @drop_col_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'ho_so_nhan_nuoi'
              AND COLUMN_NAME = 'thu_cung_id'
        ),
        'ALTER TABLE ho_so_nhan_nuoi DROP COLUMN thu_cung_id',
        'SELECT 1'
    )
);
PREPARE stmt_drop_col FROM @drop_col_sql;
EXECUTE stmt_drop_col;
DEALLOCATE PREPARE stmt_drop_col;

-- 5. Đảm bảo cột bai_dang_id là NOT NULL
ALTER TABLE ho_so_nhan_nuoi
    MODIFY COLUMN bai_dang_id BINARY(16) NOT NULL;
