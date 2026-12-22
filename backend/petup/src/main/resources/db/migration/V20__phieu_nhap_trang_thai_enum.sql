-- Thu gọn enum phieu_nhap.trang_thai chỉ còn BAN_NHAP và DA_HOAN_THANH (bỏ DA_HUY)
DELETE FROM chi_tiet_phieu_nhap
WHERE phieu_nhap_id IN (SELECT id FROM phieu_nhap WHERE trang_thai = 'DA_HUY');

DELETE FROM phieu_nhap
WHERE trang_thai = 'DA_HUY';

ALTER TABLE phieu_nhap
    MODIFY COLUMN trang_thai ENUM('BAN_NHAP', 'DA_HOAN_THANH') NOT NULL DEFAULT 'BAN_NHAP';
