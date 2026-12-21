-- =====================================================================
-- MIGRATION: THAY THẾ CỘT gia_nhap BẰNG gia_von TRONG BẢNG san_pham
-- =====================================================================

-- Bước 1: Thêm cột gia_von (giá vốn bình quân hiện tại của sản phẩm)
ALTER TABLE san_pham
ADD COLUMN gia_von DECIMAL(38,2) DEFAULT 0.00;

-- Bước 2: Đối với các sản phẩm đã có lịch sử nhập hàng trong chi_tiet_phieu_nhap,
-- tính giá vốn bình quân gia quyền từ dữ liệu lịch sử nhập hàng thực tế:
UPDATE san_pham sp
JOIN (
    SELECT ct.san_pham_id,
           ROUND(SUM(ct.so_luong * ct.don_gia_nhap) / SUM(ct.so_luong), 2) AS gia_von_binh_quan
    FROM chi_tiet_phieu_nhap ct
    JOIN phieu_nhap pn ON ct.phieu_nhap_id = pn.id
    WHERE pn.trang_thai != 'DA_HUY'
      AND ct.so_luong > 0
    GROUP BY ct.san_pham_id
) hist ON sp.id = hist.san_pham_id
SET sp.gia_von = hist.gia_von_binh_quan;

-- Bước 3: Đối với các sản phẩm chưa có lịch sử phiếu nhập nhưng đã có tồn kho ban đầu,
-- khởi tạo gia_von từ gia_nhap cũ trước khi xóa cột gia_nhap:
UPDATE san_pham
SET gia_von = CASE
    WHEN COALESCE(so_luong_ton, 0) > 0 THEN COALESCE(gia_nhap, 0.00)
    ELSE 0.00
END
WHERE gia_von IS NULL OR gia_von = 0.00;

-- Bước 4: Xóa hoàn toàn cột gia_nhap khỏi bảng san_pham
ALTER TABLE san_pham
DROP COLUMN gia_nhap;
