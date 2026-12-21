-- ============================================================================
-- V12: Tạo bảng LIEN_HE để lưu lời nhắn từ trang Liên hệ (/lien-he)
-- ============================================================================

CREATE TABLE IF NOT EXISTS lien_he (
    id BINARY(16) NOT NULL PRIMARY KEY,
    nguoi_dung_id BINARY(16) NULL,
    ho_ten VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    so_dien_thoai VARCHAR(20) NULL,
    noi_dung TEXT NOT NULL,
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'CHUA_XU_LY',
    ghi_chu_phan_hoi TEXT NULL,
    nguoi_xu_ly_id BINARY(16) NULL,
    ngay_gui DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    ngay_xu_ly DATETIME(6) NULL,
    CONSTRAINT fk_lien_he_nguoi_dung FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id) ON DELETE SET NULL,
    CONSTRAINT fk_lien_he_nguoi_xu_ly FOREIGN KEY (nguoi_xu_ly_id) REFERENCES nguoi_dung(id) ON DELETE SET NULL,
    INDEX idx_lien_he_trang_thai_ngay_gui (trang_thai, ngay_gui)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
