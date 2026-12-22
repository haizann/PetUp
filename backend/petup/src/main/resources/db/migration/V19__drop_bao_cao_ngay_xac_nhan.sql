-- Xóa cột dư thừa ngay_xac_nhan khỏi bảng bao_cao
-- Lý do: thời điểm xác nhận/đánh giá báo cáo đã được lưu tại danh_gia_bao_cao.ngay_danh_gia

SET @drop_col_sql := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'bao_cao'
              AND COLUMN_NAME = 'ngay_xac_nhan'
        ),
        'ALTER TABLE bao_cao DROP COLUMN ngay_xac_nhan',
        'SELECT 1'
    )
);
PREPARE stmt_drop_ngay_xac_nhan FROM @drop_col_sql;
EXECUTE stmt_drop_ngay_xac_nhan;
DEALLOCATE PREPARE stmt_drop_ngay_xac_nhan;
