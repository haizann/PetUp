-- Migration: Bo sung truong phan loai don hang mua kem va thanh toan chuyen khoan ngan hang (VietQR)

DELIMITER $$

CREATE PROCEDURE MigrateOrderBundleAndBankPayment()
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'loai_don_hang'
    ) THEN
        ALTER TABLE don_hang ADD COLUMN loai_don_hang VARCHAR(30) DEFAULT 'DON_LE';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'thoi_gian_thanh_toan'
    ) THEN
        ALTER TABLE don_hang ADD COLUMN thoi_gian_thanh_toan DATETIME(6) NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'khach_da_chuyen_khoan'
    ) THEN
        ALTER TABLE don_hang ADD COLUMN khach_da_chuyen_khoan BIT(1) DEFAULT 0;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'don_hang' AND COLUMN_NAME = 'anh_minh_chung_thanh_toan'
    ) THEN
        ALTER TABLE don_hang ADD COLUMN anh_minh_chung_thanh_toan VARCHAR(500) NULL;
    END IF;

    UPDATE don_hang
    SET loai_don_hang = CASE WHEN ho_so_nhan_nuoi_id IS NOT NULL THEN 'MUA_KEM_NHAN_NUOI' ELSE 'DON_LE' END
    WHERE loai_don_hang IS NULL;

    UPDATE don_hang
    SET khach_da_chuyen_khoan = 0
    WHERE khach_da_chuyen_khoan IS NULL;
END$$

DELIMITER ;

CALL MigrateOrderBundleAndBankPayment();
DROP PROCEDURE IF EXISTS MigrateOrderBundleAndBankPayment;
