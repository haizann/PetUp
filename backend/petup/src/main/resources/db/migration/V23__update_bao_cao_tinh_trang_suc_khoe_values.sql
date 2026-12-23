-- Cập nhật giá trị cột tinh_trang_suc_khoe trong bảng bao_cao sang enum mới:
-- KHOE_MANH, ON_DINH, CAN_THEO_DOI, QUA_DOI
UPDATE bao_cao
SET tinh_trang_suc_khoe = 'KHOE_MANH'
WHERE tinh_trang_suc_khoe = 'BINH_THUONG';

UPDATE bao_cao
SET tinh_trang_suc_khoe = 'QUA_DOI'
WHERE tinh_trang_suc_khoe = 'DA_MAT';
