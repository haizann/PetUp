-- ============================================================================
-- V9: Tạo bảng NHA_CUNG_CAP và nối trực tiếp với PHIEU_NHAP
-- Quan hệ: NHA_CUNG_CAP (1) ---- (N) PHIEU_NHAP
-- ============================================================================

-- 1. Tạo bảng nha_cung_cap
CREATE TABLE IF NOT EXISTS nha_cung_cap (
    id BINARY(16) NOT NULL PRIMARY KEY,
    ten_nha_cung_cap VARCHAR(255) NOT NULL,
    nguoi_dai_dien VARCHAR(255) NULL,
    so_dien_thoai VARCHAR(20) NULL,
    email VARCHAR(255) NULL,
    dia_chi VARCHAR(500) NULL,
    ghi_chu TEXT NULL,
    trang_thai BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Thêm cột khóa ngoại nha_cung_cap_id vào bảng phieu_nhap (nếu chưa có)
ALTER TABLE phieu_nhap
    ADD COLUMN IF NOT EXISTS nha_cung_cap_id BINARY(16) NULL;

-- 3. Chuyển dữ liệu nhà cung cấp dạng text cũ từ phieu_nhap sang bảng nha_cung_cap (nếu cột nha_cung_cap còn tồn tại)
INSERT INTO nha_cung_cap (id, ten_nha_cung_cap, trang_thai)
SELECT UUID_TO_BIN(UUID()), TRIM(p.nha_cung_cap), TRUE
FROM phieu_nhap p
WHERE p.nha_cung_cap IS NOT NULL
  AND TRIM(p.nha_cung_cap) <> ''
  AND NOT EXISTS (
      SELECT 1
      FROM nha_cung_cap n
      WHERE LOWER(TRIM(n.ten_nha_cung_cap)) = LOWER(TRIM(p.nha_cung_cap))
  )
GROUP BY TRIM(p.nha_cung_cap);

-- 4. Gắn khóa ngoại nha_cung_cap_id cho các phiếu nhập cũ tương ứng
UPDATE phieu_nhap p
JOIN nha_cung_cap n
  ON LOWER(TRIM(n.ten_nha_cung_cap)) = LOWER(TRIM(p.nha_cung_cap))
SET p.nha_cung_cap_id = n.id
WHERE p.nha_cung_cap_id IS NULL
  AND p.nha_cung_cap IS NOT NULL
  AND TRIM(p.nha_cung_cap) <> '';

-- 5. Tạo khóa ngoại NHA_CUNG_CAP (1) ---- (N) PHIEU_NHAP
ALTER TABLE phieu_nhap
    ADD CONSTRAINT fk_phieu_nhap_nha_cung_cap
    FOREIGN KEY (nha_cung_cap_id) REFERENCES nha_cung_cap(id);

-- 6. Xóa cột text cũ nha_cung_cap sau khi đã nối trực tiếp qua nha_cung_cap_id
ALTER TABLE phieu_nhap
    DROP COLUMN nha_cung_cap;
