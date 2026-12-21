-- ============================================================================
-- PetUp Đà Nẵng — Bộ dữ liệu thực tế cho toàn bộ hệ thống cứu trợ & cửa hàng
-- Giữ nguyên toàn bộ tài khoản đăng nhập hiện có (trừ test_auth_*)
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Dọn dữ liệu test cũ trong các bảng nghiệp vụ (giữ nguyên nguoi_dung thật)
TRUNCATE TABLE danh_gia_bao_cao;
TRUNCATE TABLE hinh_anh_bao_cao;
TRUNCATE TABLE bao_cao;
TRUNCATE TABLE phieu_ban_giao;
TRUNCATE TABLE cau_tra_loi_khao_sat;
TRUNCATE TABLE phieu_khao_sat;
TRUNCATE TABLE chi_tiet_don_hang;
TRUNCATE TABLE don_hang;
TRUNCATE TABLE chi_tiet_gio_hang;
TRUNCATE TABLE gio_hang;
TRUNCATE TABLE chi_tiet_phieu_nhap;
TRUNCATE TABLE phieu_nhap;
TRUNCATE TABLE ho_so_nhan_nuoi;
TRUNCATE TABLE hinh_anh_bai_dang;
TRUNCATE TABLE bai_dang_nhan_nuoi;
TRUNCATE TABLE lich_su_tiem_chung;
TRUNCATE TABLE ho_so_y_te;
TRUNCATE TABLE thu_cung;
TRUNCATE TABLE cau_hoi_khao_sat;
TRUNCATE TABLE san_pham;
TRUNCATE TABLE danh_muc_san_pham;
TRUNCATE TABLE nha_cung_cap;
TRUNCATE TABLE vac_xin;
TRUNCATE TABLE don_ung_ho;

-- Xóa tài khoản test tự động (nếu có)
DELETE FROM nguoi_dung WHERE ten_dang_nhap LIKE 'test_auth_%';

-- Chuẩn hóa cột phieu_nhap (đảm bảo cột nha_cung_cap_id có khóa ngoại chuẩn với nha_cung_cap)
SET @drop_old_col := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'phieu_nhap' AND COLUMN_NAME = 'nha_cung_cap'
        ),
        'ALTER TABLE phieu_nhap DROP COLUMN nha_cung_cap',
        'SELECT 1'
    )
);
PREPARE stmt FROM @drop_old_col;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @add_fk := (
    SELECT IF(
        NOT EXISTS(
            SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'phieu_nhap'
              AND CONSTRAINT_NAME = 'fk_phieu_nhap_nha_cung_cap'
        ),
        'ALTER TABLE phieu_nhap ADD CONSTRAINT fk_phieu_nhap_nha_cung_cap FOREIGN KEY (nha_cung_cap_id) REFERENCES nha_cung_cap(id)',
        'SELECT 1'
    )
);
PREPARE stmt FROM @add_fk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 2. TÀI KHOẢN NGƯỜI DÙNG (Giữ nguyên tài khoản cũ + thêm khách hàng thực tế)
-- ============================================================================
SET @pw_hash := (SELECT mat_khau FROM nguoi_dung WHERE ten_dang_nhap = 'khachhang' LIMIT 1);
SET @u_quanly := (SELECT id FROM nguoi_dung WHERE ten_dang_nhap = 'quanly' LIMIT 1);
SET @u_cuutro := (SELECT id FROM nguoi_dung WHERE ten_dang_nhap = 'cuutro' LIMIT 1);
SET @u_bacsi := (SELECT id FROM nguoi_dung WHERE ten_dang_nhap = 'bacsi' LIMIT 1);
SET @u_nhanvien := (SELECT id FROM nguoi_dung WHERE ten_dang_nhap = 'nhanvien' LIMIT 1);
SET @u_khachhang := (SELECT id FROM nguoi_dung WHERE ten_dang_nhap = 'khachhang' LIMIT 1);

-- Cập nhật đầy đủ địa chỉ / SĐT cho tài khoản khachhang mẫu nếu còn trống
UPDATE nguoi_dung
SET so_dien_thoai = COALESCE(NULLIF(so_dien_thoai, ''), '0905678123'),
    dia_chi = COALESCE(NULLIF(dia_chi, ''), '48 Nguyễn Văn Linh, Hải Châu, Đà Nẵng')
WHERE id = @u_khachhang;

-- Thêm 5 khách hàng thực tế tại Đà Nẵng (id cố định để chạy lại an toàn)
SET @u_minhanh := UUID_TO_BIN('aec9a18e-123c-4e9f-a46b-6641aa69b5de');
SET @u_hoangnam := UUID_TO_BIN('75d011a3-80c1-48a8-a4a1-301f595cfa48');
SET @u_thaochi := UUID_TO_BIN('50405c57-f9cd-41a7-85d2-e0b8361ddfd7');
SET @u_quocbao := UUID_TO_BIN('0339a949-886b-4dac-bb8a-a05153cbe6f6');
SET @u_lanphuong := UUID_TO_BIN('7f8ae21d-6b61-4737-8df1-ed30a578e7b8');

INSERT IGNORE INTO nguoi_dung (id, ten_dang_nhap, email, mat_khau, ho_ten, so_dien_thoai, dia_chi, gioi_tinh, ngay_sinh, vai_tro, trang_thai, nha_cung_cap_dang_nhap, co_mat_khau, token_version, ngay_tao, ngay_cap_nhat) VALUES
(@u_minhanh, 'minhanh', 'minhanh.dn@gmail.com', @pw_hash, 'Phạm Minh Anh', '0905112233', '125 Bạch Đằng, Hải Châu, Đà Nẵng', 'Nữ', '1997-04-18', 'KHACH_HANG', 1, 'LOCAL', 1, 0, '2026-08-10 09:00:00', '2026-12-01 09:00:00'),
(@u_hoangnam, 'hoangnam', 'hoangnam.dn@gmail.com', @pw_hash, 'Nguyễn Hoàng Nam', '0914223344', '28 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng', 'Nam', '1994-09-22', 'KHACH_HANG', 1, 'LOCAL', 1, 0, '2026-07-15 10:30:00', '2026-12-01 10:30:00'),
(@u_thaochi, 'thaochi', 'thaochi.pet@gmail.com', @pw_hash, 'Trần Thảo Chi', '0935334455', '64 Điện Biên Phủ, Thanh Khê, Đà Nẵng', 'Nữ', '1999-11-05', 'KHACH_HANG', 1, 'LOCAL', 1, 0, '2026-09-20 14:15:00', '2026-12-05 14:15:00'),
(@u_quocbao, 'quocbao', 'quocbao.dn@gmail.com', @pw_hash, 'Đặng Quốc Bảo', '0987445566', '19 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng', 'Nam', '1996-02-12', 'KHACH_HANG', 1, 'LOCAL', 1, 0, '2026-10-05 08:45:00', '2026-12-08 08:45:00'),
(@u_lanphuong, 'lanphuong', 'lanphuong.dn@gmail.com', @pw_hash, 'Võ Lan Phương', '0978556677', '82 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng', 'Nữ', '1998-07-30', 'KHACH_HANG', 1, 'LOCAL', 1, 0, '2026-10-18 16:00:00', '2026-12-10 16:00:00');

-- ============================================================================
-- 3. VẮC XIN (6 loại vắc xin thú y thật)
-- ============================================================================
SET @vx_7benh := UUID_TO_BIN('cf48ec5c-c2c6-44d3-9201-b6073fe468b4');
SET @vx_dai := UUID_TO_BIN('66bf9567-ea3c-43a5-96f4-748d0816261f');
SET @vx_4benhmeo := UUID_TO_BIN('b51552e5-1286-4459-878e-773ddf768bdd');
SET @vx_eurican := UUID_TO_BIN('e4b93d99-9475-42be-9a6c-0f5d3bd2f7b7');
SET @vx_purevax := UUID_TO_BIN('0ff49b82-2de1-4e3c-8404-30c99c202555');
SET @vx_hocui := UUID_TO_BIN('2f966147-032c-41b3-b763-68dfb3ac920b');

INSERT INTO vac_xin (id, ten_vac_xin, doi_tuong, cong_dung, cach_su_dung, luu_y) VALUES
(@vx_7benh, 'Vanguard Plus 5/CV-L (Phòng 7 bệnh chó)', 'CHO', 'Phòng Carre, Parvo, Viêm gan truyền nhiễm, Ho cũi chó, Phó cúm, Leptospira và Coronavirus.', 'Tiêm dưới da 1ml/liều, nhắc lại sau 21-28 ngày và định kỳ hằng năm.', 'Không tắm trong 5-7 ngày sau tiêm, theo dõi phản ứng dị ứng 30 phút đầu.'),
(@vx_dai, 'Rabisin (Phòng bệnh dại)', 'CA_HAI', 'Tạo miễn dịch phòng virus bệnh dại cho chó và mèo từ 12 tuần tuổi trở lên.', 'Tiêm bắp hoặc tiêm dưới da 1ml/liều, nhắc lại hằng năm.', 'Chỉ tiêm khi thú cưng hoàn toàn khỏe mạnh, không sốt, đã tẩy giun.'),
(@vx_4benhmeo, 'Felocell 4 (Phòng 4 bệnh mèo)', 'MEO', 'Phòng Giảm bạch cầu (FPV), Viêm mũi khí quản (FHV), Calicivirus (FCV) và Chlamydia.', 'Tiêm dưới da 1ml/liều từ 8 tuần tuổi, nhắc lại sau 3-4 tuần.', 'Tránh để mèo stress hoặc đi mưa trong tuần đầu sau tiêm.'),
(@vx_eurican, 'Eurican DHPPi2-L (Phòng 7 bệnh chó)', 'CHO', 'Vắc xin Pháp phòng 7 bệnh truyền nhiễm nguy hiểm thường gặp ở chó con và chó trưởng thành.', 'Tiêm dưới da vùng gáy, liệu trình 2-3 mũi cho chó con.', 'Bảo quản lạnh 2-8°C, không đông đá.'),
(@vx_purevax, 'Purevax RCPCh (Phòng 4 bệnh mèo)', 'MEO', 'Vắc xin không chất bổ trợ an toàn cao, phòng 4 bệnh truyền nhiễm phổ biến ở mèo.', 'Tiêm dưới da 1ml/liều, nhắc lại định kỳ mỗi năm.', 'Phù hợp cho mèo nhạy cảm và mèo con đang phục hồi.'),
(@vx_hocui, 'Nobivac KC (Phòng ho cũi chó)', 'CHO', 'Phòng bệnh viêm khí phế quản truyền nhiễm do Bordetella và Parainfluenza ở chó.', 'Nhỏ mũi trực tiếp 0.4ml, bảo vệ trong 12 tháng.', 'Nên dùng cho chó sống trong môi trường tập thể hoặc trung tâm cứu trợ.');

-- ============================================================================
-- 4. THÚ CƯNG (16 bé đầy đủ trạng thái: 8 chờ nhận nuôi, 2 chờ đăng bài,
--    1 đang điều trị, 1 chờ khám, 3 đã nhận nuôi, 1 đã mất)
-- ============================================================================
SET @pet_bong := UUID_TO_BIN('d606dccd-bda6-4fa9-9312-9b417d19641b');
SET @pet_milo := UUID_TO_BIN('ab142f66-0179-4c42-aa86-d07ae9aa2df9');
SET @pet_mochi := UUID_TO_BIN('9141856d-b4ff-4457-8f57-43c73ee9d278');
SET @pet_mun := UUID_TO_BIN('cd8841e4-8eb2-4db8-9033-b716d387e86f');
SET @pet_caphe := UUID_TO_BIN('943fc217-0492-4fe3-9ac5-7b86ba65e79a');
SET @pet_sua := UUID_TO_BIN('bcde162d-e315-4e89-9b85-eb233e548ba8');
SET @pet_gau := UUID_TO_BIN('76fd332f-221d-46f9-be41-0963feec9293');
SET @pet_cam := UUID_TO_BIN('e8eac7bc-8b3b-4aa1-859b-4bea83ae2967');
SET @pet_bo := UUID_TO_BIN('ffe93a6e-8b75-4f8d-8e17-03da83931512');
SET @pet_lucky := UUID_TO_BIN('17f5332c-7e0e-4846-9b54-95e9ff5b858a');
SET @pet_na := UUID_TO_BIN('78f4af23-24e1-4bae-bc9a-2432502ebd04');
SET @pet_tom := UUID_TO_BIN('27d6267e-9dc2-4832-a120-19ee7056d82a');
SET @pet_miumiu := UUID_TO_BIN('821db993-78a3-4bbc-858d-f3c17d2b6a1c');
SET @pet_vangoi := UUID_TO_BIN('ff1814f9-f9b2-4532-93ce-85303daddff8');
SET @pet_xu := UUID_TO_BIN('1662f516-1e59-4c79-9ec0-c20c4833f3e2');
SET @pet_bi := UUID_TO_BIN('b8d5ffd2-d88b-49df-9277-de1a8ea238a5');

INSERT INTO thu_cung (id, ten_thu_cung, loai, gioi_tinh, nhom_tuoi, can_nang, mo_ta, hinh_anh, dia_chi_cuu_ho, nguon_tiep_nhan, ngay_tiep_nhan, trang_thai, ngay_tao, ngay_cap_nhat) VALUES
(@pet_bong, 'Bé Bông', 'Chó', 'Cái', 'BE_CON', 3.40, 'Bé Poodle lai lông xoăn trắng kem rất quấn người, thích được bế và đi dạo buổi chiều. Đã tiêm phòng đủ 2 mũi và tẩy giun định kỳ.', 'https://images.unsplash.com/photo-1591160690555-5debfba289f0?auto=format&fit=crop&w=900&q=85', 'Bãi biển Mỹ Khê, Sơn Trà, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-10-20', 'DANG_CHO_NHAN_NUOI', '2026-10-20 09:00:00', '2026-12-10 09:00:00'),
(@pet_milo, 'Milo', 'Chó', 'Đực', 'TRUONG_THANH', 9.50, 'Chó cỏ lông vàng mượt, tính tình điềm đạm, rất thông minh và biết đi vệ sinh đúng chỗ. Phù hợp với gia đình có sân hoặc hay đi dạo công viên.', 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=85', 'Công viên 29/3, Thanh Khê, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-10-08', 'DANG_CHO_NHAN_NUOI', '2026-10-08 10:15:00', '2026-12-09 10:15:00'),
(@pet_mochi, 'Mochi', 'Mèo', 'Cái', 'BE_CON', 1.80, 'Bé mèo tam thể khoảng 4 tháng tuổi, mắt tròn to, hay dụi đầu làm nũng và thích chơi cần câu lông vũ. Ăn hạt và pate rất ngoan.', 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=900&q=85', 'Chợ Cồn, Hải Châu, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-02', 'DANG_CHO_NHAN_NUOI', '2026-11-02 15:20:00', '2026-12-10 15:20:00'),
(@pet_mun, 'Mun', 'Mèo', 'Đực', 'TRUONG_THANH', 4.20, 'Mèo đen tuyền mắt hổ phách cực kỳ hiền lành, đã triệt sản và tiêm phòng đầy đủ. Thích nằm phơi nắng bên cửa sổ và rất hợp nuôi căn hộ.', 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=85', 'Khu đô thị FPT, Ngũ Hành Sơn, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-10-28', 'DANG_CHO_NHAN_NUOI', '2026-10-28 11:00:00', '2026-12-08 11:00:00'),
(@pet_caphe, 'Cà Phê', 'Chó', 'Đực', 'TRUONG_THANH', 8.20, 'Bé Corgi lai chân ngắn, màu nâu cà phê cực đáng yêu, năng động và thân thiện với trẻ nhỏ. Đã kiểm tra sức khỏe tổng quát đạt chuẩn.', 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=85', 'Đường Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-12', 'DANG_CHO_NHAN_NUOI', '2026-11-12 08:40:00', '2026-12-11 08:40:00'),
(@pet_sua, 'Sữa', 'Mèo', 'Cái', 'BE_CON', 2.10, 'Mèo lông trắng xám mềm mịn, tính tình nhẹ nhàng, sạch sẽ và biết dùng khay cát kín. Đã tiêm đủ 2 mũi 4 bệnh và tẩy giun.', 'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=900&q=85', 'Khu dân cư Hòa Xuân, Cẩm Lệ, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-18', 'DANG_CHO_NHAN_NUOI', '2026-11-18 13:30:00', '2026-12-11 13:30:00'),
(@pet_gau, 'Gấu', 'Chó', 'Đực', 'LON_TUOI', 13.50, 'Chú chó lớn tuổi lông xù nâu đậm, rất trung thành, ít sủa và thích yên tĩnh. Trung tâm mong tìm một mái ấm kiên nhẫn yêu thương tuổi già của bé.', 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=85', 'Xã Hòa Tiến, Hòa Vang, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-10-05', 'DANG_CHO_NHAN_NUOI', '2026-10-05 16:45:00', '2026-12-10 16:45:00'),
(@pet_cam, 'Cam', 'Mèo', 'Đực', 'TRUONG_THANH', 4.60, 'Mèo mướp vàng béo tròn, ăn khỏe ngủ ngon, thích được gãi cằm và chơi đùa cùng các bé mèo khác. Đã triệt sản.', 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=900&q=85', 'Đường Phạm Văn Đồng, Sơn Trà, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-24', 'DANG_CHO_NHAN_NUOI', '2026-11-24 09:20:00', '2026-12-12 09:20:00'),
(@pet_bo, 'Bơ', 'Mèo', 'Cái', 'BE_CON', 1.60, 'Mèo Bicolor trắng đen nhỏ nhắn được cứu từ ống thoát nước, nay đã khỏe mạnh hoàn toàn, đủ điều kiện đăng bài tìm mái ấm.', 'https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&w=900&q=85', 'Đường Trưng Nữ Vương, Hải Châu, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-28', 'DANG_CHO_DANG_BAI', '2026-11-28 10:00:00', '2026-12-12 14:00:00'),
(@pet_lucky, 'Lucky', 'Chó', 'Đực', 'TRUONG_THANH', 6.20, 'Bé chó Nhật lai lông trắng nâu rất thân thiện, đã khỏi hoàn toàn vết thương chân và hoàn tất tiêm phòng 7 bệnh, sẵn sàng đăng bài.', 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=85', 'Đường Hà Huy Tập, Thanh Khê, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-26', 'DANG_CHO_DANG_BAI', '2026-11-26 14:10:00', '2026-12-12 16:00:00'),
(@pet_na, 'Na', 'Mèo', 'Cái', 'BE_CON', 1.40, 'Bé mèo con được tiếp nhận trong tình trạng suy dinh dưỡng và nấm da nhẹ, hiện đang được bác sĩ theo dõi tắm thuốc và bổ sung dinh dưỡng.', 'https://images.unsplash.com/photo-1526336024174-e58f5cdd8e13?auto=format&fit=crop&w=900&q=85', 'Cầu Rồng, Hải Châu, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-12-05', 'DANG_DIEU_TRI', '2026-12-05 18:00:00', '2026-12-11 09:30:00'),
(@pet_tom, 'Tôm', 'Chó', 'Đực', 'TRUONG_THANH', 4.80, 'Bé chó nhỏ mới được tình nguyện viên tiếp nhận hôm nay, tinh thần tỉnh táo, đang chờ bác sĩ khám tổng quát đầu vào.', 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=900&q=85', 'Đường Ngô Quyền, Sơn Trà, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-12-13', 'CHO_KHAM', '2026-12-13 08:30:00', '2026-12-13 08:30:00'),
(@pet_miumiu, 'Miu Miu', 'Mèo', 'Cái', 'TRUONG_THANH', 3.90, 'Mèo mướp trắng ngoan ngoãn, thích cuộn tròn bên chủ. Đã tìm được gia đình yêu thương tại quận Hải Châu.', 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=900&q=85', 'Đường Trần Phú, Hải Châu, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-09-01', 'DA_DUOC_NHAN_NUOI', '2026-09-01 09:00:00', '2026-10-14 10:00:00'),
(@pet_vangoi, 'Vàng Ơi', 'Chó', 'Đực', 'TRUONG_THANH', 11.20, 'Chú chó ta thông minh được cứu hộ khỏi khu vực giải tỏa, nay đã có mái ấm hạnh phúc cùng gia đình chị Minh Anh.', 'https://images.unsplash.com/photo-1561037404-61cd46aa615b?auto=format&fit=crop&w=900&q=85', 'Đường Nguyễn Tất Thành, Thanh Khê, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-08-20', 'DA_DUOC_NHAN_NUOI', '2026-08-20 11:00:00', '2026-10-04 15:00:00'),
(@pet_xu, 'Xù', 'Chó', 'Cái', 'LON_TUOI', 5.40, 'Bé chó xù trắng hiền lành đã hoàn tất hành trình 90 ngày báo cáo sau nhận nuôi với kết quả chăm sóc tuyệt vời.', 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=85', 'Đường Hoàng Diệu, Hải Châu, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-07-15', 'DA_DUOC_NHAN_NUOI', '2026-07-15 08:30:00', '2026-09-04 10:00:00'),
(@pet_bi, 'Bi', 'Chó', 'Đực', 'BE_CON', 1.90, 'Bé chó con bị bỏ rơi trong cơn mưa lớn, nhập viện trong tình trạng nhiễm Parvo cấp tính nặng.', 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=85', 'Bến xe Trung tâm, Cẩm Lệ, Đà Nẵng', 'TRUNG_TAM_CUU_TRO', '2026-11-10', 'DA_MAT', '2026-11-10 19:20:00', '2026-11-14 07:45:00');

-- ============================================================================
-- 5. HỒ SƠ Y TẾ & LỊCH SỬ TIÊM CHỦNG
-- ============================================================================
INSERT INTO ho_so_y_te (id, thu_cung_id, bac_si_id, can_nang, tinh_trang_suc_khoe, benh_ly, ket_luan, du_dieu_kien_nhan_nuoi, ngay_kiem_tra, ghi_chu) VALUES
(UUID_TO_BIN(UUID()), @pet_bong, @u_bacsi, 3.40, 'Khỏe mạnh, lông sạch, ăn uống tốt, phản xạ linh hoạt', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-10-25 09:30:00', 'Đã tẩy giun và tiêm đủ 2 mũi phòng bệnh.'),
(UUID_TO_BIN(UUID()), @pet_milo, @u_bacsi, 9.50, 'Thể trạng tốt, tim phổi bình thường, răng miệng sạch', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-10-14 10:00:00', 'Đã triệt sản và tiêm phòng dại.'),
(UUID_TO_BIN(UUID()), @pet_mochi, @u_bacsi, 1.80, 'Nhanh nhẹn, mắt sáng, không rận tai, ăn hạt tốt', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-11-06 14:20:00', 'Đủ điều kiện nhận nuôi ngay.'),
(UUID_TO_BIN(UUID()), @pet_mun, @u_bacsi, 4.20, 'Sức khỏe ổn định, đã triệt sản an toàn, vết mổ lành hẳn', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-11-03 11:15:00', 'Rất phù hợp nuôi trong căn hộ.'),
(UUID_TO_BIN(UUID()), @pet_caphe, @u_bacsi, 8.20, 'Năng động, vận động bình thường, bộ lông khỏe', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-11-16 09:00:00', 'Đã tiêm 7 bệnh và phòng dại.'),
(UUID_TO_BIN(UUID()), @pet_sua, @u_bacsi, 2.10, 'Da lông sạch sẽ, cân nặng đạt chuẩn mèo con 5 tháng', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-11-22 15:00:00', 'Đủ điều kiện tìm chủ.'),
(UUID_TO_BIN(UUID()), @pet_gau, @u_bacsi, 13.50, 'Ổn định, các chỉ số máu tốt so với chó lớn tuổi', 'Thoái hóa khớp nhẹ theo tuổi', 'DU_DIEU_KIEN', 1, '2026-10-12 16:00:00', 'Khuyến nghị bổ sung canxi và không vận động quá mạnh.'),
(UUID_TO_BIN(UUID()), @pet_cam, @u_bacsi, 4.60, 'Thể trạng rất tốt, đã triệt sản, không ký sinh trùng', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-11-28 10:30:00', 'Sẵn sàng về nhà mới.'),
(UUID_TO_BIN(UUID()), @pet_bo, @u_bacsi, 1.60, 'Đã phục hồi hoàn toàn, ăn uống khỏe, test âm tính FPV', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-12-12 14:00:00', 'Chuyển quản lý tạo bài đăng nhận nuôi.'),
(UUID_TO_BIN(UUID()), @pet_lucky, @u_bacsi, 6.20, 'Vết thương chân sau đã lành hẳn, đi lại bình thường', 'Không còn bệnh lý', 'DU_DIEU_KIEN', 1, '2026-12-12 16:00:00', 'Đủ điều kiện đăng bài nhận nuôi.'),
(UUID_TO_BIN(UUID()), @pet_na, @u_bacsi, 1.40, 'Đang phục hồi cân nặng, còn mảng nấm da nhỏ ở tai trái', 'Nấm da nhẹ (Microsporum), suy dinh dưỡng', 'CAN_DIEU_TRI', 0, '2026-12-08 09:30:00', 'Tắm Nizoral 2 lần/tuần và bôi thuốc kháng nấm, tái khám sau 10 ngày.'),
(UUID_TO_BIN(UUID()), @pet_miumiu, @u_bacsi, 3.90, 'Khỏe mạnh toàn diện, đã tiêm phòng đầy đủ', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-09-08 10:00:00', 'Đủ điều kiện nhận nuôi.'),
(UUID_TO_BIN(UUID()), @pet_vangoi, @u_bacsi, 11.20, 'Khỏe mạnh, thân thiện, đã tiêm phòng dại và 7 bệnh', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-08-28 11:00:00', 'Đủ điều kiện nhận nuôi.'),
(UUID_TO_BIN(UUID()), @pet_xu, @u_bacsi, 5.40, 'Sức khỏe tốt, da lông sạch sẽ', 'Không có bệnh lý', 'DU_DIEU_KIEN', 1, '2026-07-22 09:00:00', 'Đủ điều kiện nhận nuôi.'),
(UUID_TO_BIN(UUID()), @pet_bi, @u_bacsi, 1.90, 'Suy kiệt nặng, nôn ói tiêu chảy ra máu do Parvovirus cấp tính', 'Nhiễm Parvovirus giai đoạn nặng, mất nước cấp', 'DA_MAT', 0, '2026-11-14 07:45:00', 'Bác sĩ đã truyền dịch và cấp cứu tích cực 4 ngày nhưng thể trạng bé quá yếu nên không qua khỏi.');

INSERT INTO lich_su_tiem_chung (id, thu_cung_id, vac_xin_id, ngay_tiem, ghi_chu) VALUES
(UUID_TO_BIN(UUID()), @pet_bong, @vx_7benh, '2026-10-22 09:00:00', 'Mũi 1 - phản ứng bình thường'),
(UUID_TO_BIN(UUID()), @pet_bong, @vx_dai, '2026-11-12 09:30:00', 'Tiêm phòng dại định kỳ'),
(UUID_TO_BIN(UUID()), @pet_milo, @vx_7benh, '2026-10-12 10:00:00', 'Nhắc lại hằng năm'),
(UUID_TO_BIN(UUID()), @pet_milo, @vx_dai, '2026-10-25 10:00:00', 'Hoàn tất tiêm phòng dại'),
(UUID_TO_BIN(UUID()), @pet_mochi, @vx_4benhmeo, '2026-11-05 14:00:00', 'Mũi 1 mèo con'),
(UUID_TO_BIN(UUID()), @pet_mun, @vx_purevax, '2026-11-01 11:00:00', 'Tiêm nhắc lại 4 bệnh mèo'),
(UUID_TO_BIN(UUID()), @pet_mun, @vx_dai, '2026-11-15 11:00:00', 'Tiêm phòng dại'),
(UUID_TO_BIN(UUID()), @pet_caphe, @vx_eurican, '2026-11-15 09:00:00', 'Mũi 7 bệnh Pháp'),
(UUID_TO_BIN(UUID()), @pet_sua, @vx_4benhmeo, '2026-11-20 15:00:00', 'Mũi 2 hoàn tất liệu trình'),
(UUID_TO_BIN(UUID()), @pet_gau, @vx_dai, '2026-10-11 16:00:00', 'Tiêm phòng dại'),
(UUID_TO_BIN(UUID()), @pet_cam, @vx_purevax, '2026-11-27 10:00:00', 'Tiêm 4 bệnh mèo'),
(UUID_TO_BIN(UUID()), @pet_bo, @vx_4benhmeo, '2026-12-08 14:00:00', 'Mũi 1 trước khi đăng bài'),
(UUID_TO_BIN(UUID()), @pet_lucky, @vx_7benh, '2026-12-10 15:30:00', 'Hoàn tất mũi 7 bệnh'),
(UUID_TO_BIN(UUID()), @pet_miumiu, @vx_4benhmeo, '2026-09-05 10:00:00', 'Đủ 2 mũi trước bàn giao'),
(UUID_TO_BIN(UUID()), @pet_vangoi, @vx_7benh, '2026-08-25 11:00:00', 'Đủ 7 bệnh & dại trước bàn giao'),
(UUID_TO_BIN(UUID()), @pet_xu, @vx_dai, '2026-07-20 09:00:00', 'Đủ mũi tiêm trước bàn giao');

-- ============================================================================
-- 6. BÀI ĐĂNG NHẬN NUÔI & HÌNH ẢNH BÀI ĐĂNG
-- ============================================================================
SET @bd_bong := UUID_TO_BIN('b842b9d7-3869-49a2-bf0b-96fc3f1713db');
SET @bd_milo := UUID_TO_BIN('7c822e1b-035d-4ff1-b7cb-35e1cdf155e0');
SET @bd_mochi := UUID_TO_BIN('502422b8-ecad-4184-a343-a22d933c25c9');
SET @bd_mun := UUID_TO_BIN('f84a1a9b-f194-43dc-be8d-b7ad39e73b27');
SET @bd_caphe := UUID_TO_BIN('d7289c55-53f6-466c-b03e-14c1e0f6bc73');
SET @bd_sua := UUID_TO_BIN('c6fa1d98-d74f-4e43-952b-e880c2b9de11');
SET @bd_gau := UUID_TO_BIN('9104cf55-b8bf-464a-977e-d92030832909');
SET @bd_cam := UUID_TO_BIN('60d9326b-9ba8-4fff-b5f8-3b158bcc0126');
SET @bd_miumiu := UUID_TO_BIN('6743b209-b8eb-4ddb-a941-8c23b678d81c');
SET @bd_vangoi := UUID_TO_BIN('32aed691-83a1-4531-8828-10cbeefab60b');
SET @bd_xu := UUID_TO_BIN('80261761-f94d-443a-8667-45adb9c5a0a4');

INSERT INTO bai_dang_nhan_nuoi (id, thu_cung_id, nguoi_dang_id, tieu_de, noi_dung, trang_thai, ngay_dang, ngay_cap_nhat) VALUES
(@bd_bong, @pet_bong, @u_cuutro, 'Tìm gia đình yêu thương cho bé Bé Bông', 'Bé Bông là bé chó Poodle lai 5 tháng tuổi cực kỳ quấn người, thích được ôm ấp và chơi ném bóng. Bé đã tiêm phòng đủ 2 mũi, tẩy giun sạch sẽ và ăn hạt rất ngoan. Mong tìm một gia đình tại Đà Nẵng sẵn sàng yêu thương bé lâu dài.', 1, '2026-10-26 09:00:00', '2026-10-26 09:00:00'),
(@bd_milo, @pet_milo, @u_cuutro, 'Tìm gia đình yêu thương cho bé Milo', 'Milo là chú chó cỏ vàng trưởng thành rất hiền lành, nghe lời và trung thành. Bé đã được triệt sản, tiêm phòng đầy đủ 7 bệnh + dại. Milo thích đi dạo công viên và rất thân thiện với người lớn lẫn trẻ em.', 1, '2026-10-15 10:30:00', '2026-10-15 10:30:00'),
(@bd_mochi, @pet_mochi, @u_cuutro, 'Tìm gia đình yêu thương cho bé Mochi', 'Mochi là bé mèo tam thể lanh lợi, biết đi vệ sinh vào khay cát từ nhỏ. Bé rất thích nằm ngủ trên đùi và kêu rừ rừ khi được vuốt ve. Cần gia đình có lưới chắn ban công an toàn.', 1, '2026-11-07 14:00:00', '2026-11-07 14:00:00'),
(@bd_mun, @pet_mun, @u_quanly, 'Tìm gia đình yêu thương cho bé Mun', 'Mun sở hữu bộ lông đen bóng mượt và đôi mắt vàng sáng. Bé đã triệt sản, tiêm phòng đủ mũi 4 bệnh và dại. Tính cách điềm tĩnh, sạch sẽ, không cào phá đồ đạc, rất lý tưởng cho gia đình sống tại căn hộ.', 1, '2026-11-04 11:30:00', '2026-11-04 11:30:00'),
(@bd_caphe, @pet_caphe, @u_cuutro, 'Tìm gia đình yêu thương cho bé Cà Phê', 'Cà Phê là anh chàng Corgi lai vui vẻ, luôn vẫy đuôi chào đón mọi người. Bé đã kiểm tra sức khỏe tổng quát đạt chuẩn và tiêm phòng đầy đủ. Phù hợp với chủ nuôi có thời gian dẫn bé vận động nhẹ mỗi ngày.', 1, '2026-11-17 09:15:00', '2026-11-17 09:15:00'),
(@bd_sua, @pet_sua, @u_cuutro, 'Tìm gia đình yêu thương cho bé Sữa', 'Bé Sữa có bộ lông trắng xám mềm mịn như bông, tính tình dịu dàng và hay quấn chân chủ. Bé ăn được cả hạt khô và pate, đã tiêm phòng đầy đủ và sẵn sàng về mái ấm mới.', 1, '2026-11-23 15:30:00', '2026-11-23 15:30:00'),
(@bd_gau, @pet_gau, @u_quanly, 'Tìm gia đình yêu thương cho bé Gấu', 'Chú chó lớn tuổi Gấu rất điềm đạm, ít sủa và giàu tình cảm. Dù đã qua tuổi hiếu động nhưng Gấu vẫn luôn mong có một góc sân ấm áp và bàn tay vuốt ve mỗi tối.', 1, '2026-10-13 16:30:00', '2026-10-13 16:30:00'),
(@bd_cam, @pet_cam, @u_cuutro, 'Tìm gia đình yêu thương cho bé Cam', 'Cam là bé mèo mướp vàng mũm mĩm, ăn ngon ngủ kỹ, siêu hòa đồng với các bạn mèo khác. Đã triệt sản và tiêm vắc xin Purevax đầy đủ.', 1, '2026-11-29 10:45:00', '2026-11-29 10:45:00'),
(@bd_miumiu, @pet_miumiu, @u_cuutro, 'Tìm gia đình yêu thương cho bé Miu Miu', 'Bé Miu Miu đã tìm được gia đình mới hạnh phúc tại quận Hải Châu, Đà Nẵng.', 0, '2026-09-10 09:00:00', '2026-10-14 10:00:00'),
(@bd_vangoi, @pet_vangoi, @u_cuutro, 'Tìm gia đình yêu thương cho bé Vàng Ơi', 'Bé Vàng Ơi đã được nhận nuôi và bàn giao thành công.', 0, '2026-09-01 11:00:00', '2026-10-04 15:00:00'),
(@bd_xu, @pet_xu, @u_quanly, 'Tìm gia đình yêu thương cho bé Xù', 'Bé Xù đã về với mái ấm yêu thương mới.', 0, '2026-07-25 09:00:00', '2026-09-04 10:00:00');

INSERT INTO hinh_anh_bai_dang (id, bai_dang_id, duong_dan_anh, la_anh_dai_dien, thu_tu) VALUES
(UUID_TO_BIN(UUID()), @bd_bong, 'https://images.unsplash.com/photo-1591160690555-5debfba289f0?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_bong, 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=900&q=85', 0, 2),
(UUID_TO_BIN(UUID()), @bd_milo, 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_milo, 'https://images.unsplash.com/photo-1561037404-61cd46aa615b?auto=format&fit=crop&w=900&q=85', 0, 2),
(UUID_TO_BIN(UUID()), @bd_mochi, 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_mochi, 'https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=900&q=85', 0, 2),
(UUID_TO_BIN(UUID()), @bd_mun, 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_mun, 'https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=900&q=85', 0, 2),
(UUID_TO_BIN(UUID()), @bd_caphe, 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_sua, 'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_gau, 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_cam, 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_miumiu, 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_vangoi, 'https://images.unsplash.com/photo-1561037404-61cd46aa615b?auto=format&fit=crop&w=900&q=85', 1, 1),
(UUID_TO_BIN(UUID()), @bd_xu, 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=85', 1, 1);

-- ============================================================================
-- 7. CÂU HỎI KHẢO SÁT NHẬN NUÔI (7 câu chuyên nghiệp)
-- ============================================================================
SET @ch_1 := UUID_TO_BIN('75d72a96-c094-4815-a16d-961ac470f1ad');
SET @ch_2 := UUID_TO_BIN('7935ae3c-0815-4883-b577-88170af47914');
SET @ch_3 := UUID_TO_BIN('a907cf05-738a-49f3-8e9a-04239afced58');
SET @ch_4 := UUID_TO_BIN('8b390049-a170-4c89-b2cf-94d6a2c4f5c9');
SET @ch_5 := UUID_TO_BIN('3d0674ed-b361-4222-be4c-70c31e5bf70f');
SET @ch_6 := UUID_TO_BIN('20fca40f-d33f-4170-bd6d-4ae12da06a77');
SET @ch_7 := UUID_TO_BIN('4f947d89-7e4d-4efb-983d-a5fc96a009cd');

INSERT INTO cau_hoi_khao_sat (id, noi_dung, loai_cau_hoi, thu_tu, bat_buoc, bat_buoc_minh_chung, trang_thai, ngay_tao, ngay_cap_nhat) VALUES
(@ch_1, 'Hiện tại bạn đang sinh sống tại loại hình nhà ở nào tại Đà Nẵng? (Vui lòng đính kèm ảnh không gian sống cho bé)', 'SINGLE_CHOICE::Nhà riêng mặt đất||Căn hộ chung cư có lưới an toàn||Nhà trọ có sự đồng ý của chủ nhà', 1, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00'),
(@ch_2, 'Các thành viên trong gia đình hoặc người ở cùng có hoàn toàn đồng ý cho bạn nhận nuôi thú cưng không?', 'YES_NO', 2, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00'),
(@ch_3, 'Kinh nghiệm chăm sóc chó/mèo trước đây của bạn như thế nào?', 'SINGLE_CHOICE::Đã từng nuôi trên 1 năm||Từng nuôi dưới 1 năm||Chưa từng nuôi nhưng đã tìm hiểu kỹ', 3, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00'),
(@ch_4, 'Ngân sách dự kiến mỗi tháng bạn dành cho thức ăn, cát vệ sinh và chăm sóc sức khỏe của bé?', 'SINGLE_CHOICE::Dưới 500.000đ/tháng||500.000đ - 1.000.000đ/tháng||Trên 1.000.000đ/tháng', 4, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00'),
(@ch_5, 'Bạn dự định thực hiện những biện pháp chăm sóc sức khỏe nào cho bé?', 'MULTIPLE_CHOICE::Tiêm phòng định kỳ hằng năm||Tẩy giun theo lịch bác sĩ||Khám thú y ngay khi bé có dấu hiệu lạ||Triệt sản đúng độ tuổi', 5, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00'),
(@ch_6, 'Khi bạn đi công tác xa hoặc về quê dịp lễ Tết, bạn dự định gửi hoặc chăm sóc bé như thế nào?', 'TEXTAREA', 6, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00'),
(@ch_7, 'Bạn có cam kết gửi báo cáo cập nhật sức khỏe định kỳ 3 kỳ (30 - 60 - 90 ngày sau nhận nuôi) cho trung tâm PetUp không?', 'YES_NO', 7, 1, 0, 1, '2026-08-01 08:00:00', '2026-08-01 08:00:00');

-- ============================================================================
-- 8. HỒ SƠ NHẬN NUÔI, PHIẾU KHẢO SÁT, PHIẾU BÀN GIAO & BÁO CÁO SAU NHẬN NUÔI
-- ============================================================================
SET @hs_miumiu := UUID_TO_BIN('17acf1bd-9314-4514-9f39-896aed705e34');
SET @hs_vangoi := UUID_TO_BIN('71ccb190-30b5-4255-b624-9355047ab425');
SET @hs_xu := UUID_TO_BIN('7891c549-9c9a-449e-944f-6d1abd460093');
SET @hs_bong := UUID_TO_BIN('00419477-c4df-4e9b-80b4-dcb9a0860c8f');
SET @hs_mochi := UUID_TO_BIN('1081007d-601b-4d14-af50-5478af64b2f9');
SET @hs_milo := UUID_TO_BIN('cefb9fb7-a39d-40c0-aadc-06b895b218d4');
SET @hs_caphe := UUID_TO_BIN('eb26cf49-9db1-4977-84a5-1f243d8abc38');
SET @hs_sua := UUID_TO_BIN('6be57b9d-dadd-4c10-8599-8761ed4caf6a');

INSERT INTO ho_so_nhan_nuoi (id, nguoi_dung_id, bai_dang_id, thu_cung_id, ly_do, trang_thai, ngay_gui, ngay_duyet, nguoi_duyet_id, ly_do_huy) VALUES
(@hs_miumiu, @u_khachhang, @bd_miumiu, @pet_miumiu, 'Gia đình mình rất yêu mèo, nhà có sân rộng và lưới ban công đầy đủ. Mong đón bé Miu Miu về làm bạn lâu dài.', 'DA_BAN_GIAO', '2026-10-08 09:30:00', '2026-10-10 14:00:00', @u_quanly, NULL),
(@hs_vangoi, @u_minhanh, @bd_vangoi, @pet_vangoi, 'Nhà riêng có sân vườn thoáng mát, cả nhà đều yêu chó ta và có kinh nghiệm nuôi chó hơn 5 năm.', 'DA_BAN_GIAO', '2026-09-28 11:00:00', '2026-10-01 09:30:00', @u_quanly, NULL),
(@hs_xu, @u_hoangnam, @bd_xu, @pet_xu, 'Mình làm việc từ xa nên có nhiều thời gian ở nhà chăm sóc bé Xù lớn tuổi, mong mang lại tuổi già bình yên cho bé.', 'DA_BAN_GIAO', '2026-08-29 15:20:00', '2026-09-01 10:00:00', @u_quanly, NULL),
(@hs_bong, @u_khachhang, @bd_bong, @pet_bong, 'Bé Miu Miu ở nhà rất hòa đồng, gia đình muốn đón thêm Bé Bông về làm bạn để hai bé chơi cùng nhau.', 'DA_DUYET', '2026-12-08 10:15:00', '2026-12-10 16:00:00', @u_quanly, NULL),
(@hs_mochi, @u_thaochi, @bd_mochi, @pet_mochi, 'Mình ở căn hộ đã lắp lưới an toàn toàn bộ ban công, có kinh nghiệm nuôi mèo 2 năm và làm việc giờ hành chính ổn định.', 'DA_DUYET', '2026-12-09 14:40:00', '2026-12-11 09:20:00', @u_quanly, NULL),
(@hs_milo, @u_quocbao, @bd_milo, @pet_milo, 'Nhà mình ở Ngũ Hành Sơn gần biển, buổi sáng hay chạy bộ nên muốn đón bé Milo về cùng đồng hành.', 'CHO_DUYET', '2026-12-12 08:50:00', NULL, NULL, NULL),
(@hs_caphe, @u_lanphuong, @bd_caphe, @pet_caphe, 'Gia đình mình có hai bé nhỏ rất thích chó Corgi, ông bà ở nhà cả ngày nên luôn có người chăm sóc bé Cà Phê.', 'CHO_DUYET', '2026-12-13 09:10:00', NULL, NULL, NULL),
(@hs_sua, @u_quocbao, @bd_sua, @pet_sua, 'Muốn nuôi thêm một bé mèo con ở phòng trọ.', 'TU_CHOI', '2026-11-26 17:00:00', '2026-11-28 11:00:00', @u_quanly, 'Phòng trọ hiện chưa có xác nhận đồng ý nuôi thú cưng từ chủ nhà và chưa lắp lưới ban công.');

-- Phiếu khảo sát & Câu trả lời cho các hồ sơ
SET @pks_1 := UUID_TO_BIN('122872cf-4c93-447e-84cf-215ab9fde6bb');
SET @pks_2 := UUID_TO_BIN('32df47b6-bd7f-476e-8bc3-eff9aec83f9b');
SET @pks_3 := UUID_TO_BIN('a483605e-52cb-4987-936f-dd586fe53560');
SET @pks_4 := UUID_TO_BIN('8c436f86-e738-49e0-8f2c-1105ccd0020c');
SET @pks_5 := UUID_TO_BIN('49f006fb-93c4-4c4a-ace0-8a8368c044ce');
SET @pks_6 := UUID_TO_BIN('a74eed68-7f28-4166-90f2-6aaa65c1d9b3');

INSERT INTO phieu_khao_sat (id, ho_so_nhan_nuoi_id, ngay_hoan_thanh) VALUES
(@pks_1, @hs_miumiu, '2026-10-08 09:30:00'),
(@pks_2, @hs_vangoi, '2026-09-28 11:00:00'),
(@pks_3, @hs_bong, '2026-12-08 10:15:00'),
(@pks_4, @hs_mochi, '2026-12-09 14:40:00'),
(@pks_5, @hs_milo, '2026-12-12 08:50:00'),
(@pks_6, @hs_caphe, '2026-12-13 09:10:00');

INSERT INTO cau_tra_loi_khao_sat (id, phieu_khao_sat_id, cau_hoi_id, cau_tra_loi) VALUES
(UUID_TO_BIN(UUID()), @pks_1, @ch_1, 'Nhà riêng mặt đất'),
(UUID_TO_BIN(UUID()), @pks_1, @ch_2, 'Có'),
(UUID_TO_BIN(UUID()), @pks_1, @ch_3, 'Đã từng nuôi trên 1 năm'),
(UUID_TO_BIN(UUID()), @pks_1, @ch_4, 'Trên 1.000.000đ/tháng'),
(UUID_TO_BIN(UUID()), @pks_1, @ch_5, 'Tiêm phòng định kỳ hằng năm, Tẩy giun theo lịch bác sĩ, Khám thú y ngay khi bé có dấu hiệu lạ'),
(UUID_TO_BIN(UUID()), @pks_1, @ch_6, 'Gửi bố mẹ chăm sóc tại nhà hoặc khách sạn thú cưng uy tín tại Đà Nẵng.'),
(UUID_TO_BIN(UUID()), @pks_1, @ch_7, 'Có'),
(UUID_TO_BIN(UUID()), @pks_3, @ch_1, 'Nhà riêng mặt đất'),
(UUID_TO_BIN(UUID()), @pks_3, @ch_2, 'Có'),
(UUID_TO_BIN(UUID()), @pks_3, @ch_3, 'Đã từng nuôi trên 1 năm'),
(UUID_TO_BIN(UUID()), @pks_3, @ch_4, 'Trên 1.000.000đ/tháng'),
(UUID_TO_BIN(UUID()), @pks_3, @ch_6, 'Có người thân ở cùng nhà hỗ trợ chăm sóc bé mỗi ngày.'),
(UUID_TO_BIN(UUID()), @pks_3, @ch_7, 'Có'),
(UUID_TO_BIN(UUID()), @pks_4, @ch_1, 'Căn hộ chung cư có lưới an toàn'),
(UUID_TO_BIN(UUID()), @pks_4, @ch_2, 'Có'),
(UUID_TO_BIN(UUID()), @pks_4, @ch_3, 'Đã từng nuôi trên 1 năm'),
(UUID_TO_BIN(UUID()), @pks_4, @ch_4, '500.000đ - 1.000.000đ/tháng'),
(UUID_TO_BIN(UUID()), @pks_4, @ch_6, 'Gửi tại phòng khám thú y quen hoặc nhờ em gái sang chăm.'),
(UUID_TO_BIN(UUID()), @pks_4, @ch_7, 'Có'),
(UUID_TO_BIN(UUID()), @pks_5, @ch_1, 'Nhà riêng mặt đất'),
(UUID_TO_BIN(UUID()), @pks_5, @ch_2, 'Có'),
(UUID_TO_BIN(UUID()), @pks_5, @ch_3, 'Từng nuôi dưới 1 năm'),
(UUID_TO_BIN(UUID()), @pks_5, @ch_4, '500.000đ - 1.000.000đ/tháng'),
(UUID_TO_BIN(UUID()), @pks_5, @ch_6, 'Nhờ anh trai ở gần nhà qua chăm sóc và dắt bé đi dạo.'),
(UUID_TO_BIN(UUID()), @pks_5, @ch_7, 'Có'),
(UUID_TO_BIN(UUID()), @pks_6, @ch_1, 'Nhà riêng mặt đất'),
(UUID_TO_BIN(UUID()), @pks_6, @ch_2, 'Có'),
(UUID_TO_BIN(UUID()), @pks_6, @ch_3, 'Đã từng nuôi trên 1 năm'),
(UUID_TO_BIN(UUID()), @pks_6, @ch_4, 'Trên 1.000.000đ/tháng'),
(UUID_TO_BIN(UUID()), @pks_6, @ch_6, 'Ông bà luôn ở nhà chăm sóc bé và đưa đi tiêm phòng đầy đủ.'),
(UUID_TO_BIN(UUID()), @pks_6, @ch_7, 'Có');

-- Phiếu bàn giao: 3 đã bàn giao + 2 đã hẹn lịch chờ bàn giao
INSERT INTO phieu_ban_giao (id, ho_so_nhan_nuoi_id, nguoi_ban_giao_id, ngay_hen, ngay_ban_giao, trang_thai, duong_dan_anh, ghi_chu) VALUES
(UUID_TO_BIN(UUID()), @hs_miumiu, @u_cuutro, '2026-10-14 09:30:00', '2026-10-14 10:00:00', 'DA_BAN_GIAO', 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=800&q=80', 'Đã bàn giao bé Miu Miu cùng sổ tiêm phòng gốc.'),
(UUID_TO_BIN(UUID()), @hs_vangoi, @u_cuutro, '2026-10-04 14:30:00', '2026-10-04 15:00:00', 'DA_BAN_GIAO', 'https://images.unsplash.com/photo-1561037404-61cd46aa615b?auto=format&fit=crop&w=800&q=80', 'Bé Vàng Ơi rất hợp với chủ mới, đã hướng dẫn chế độ ăn.'),
(UUID_TO_BIN(UUID()), @hs_xu, @u_quanly, '2026-09-04 09:30:00', '2026-09-04 10:00:00', 'DA_BAN_GIAO', 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=800&q=80', 'Bàn giao thành công, chủ nuôi chuẩn bị sẵn lồng vận chuyển.'),
(UUID_TO_BIN(UUID()), @hs_bong, NULL, '2026-12-15 09:30:00', NULL, 'CHO_BAN_GIAO', NULL, 'Vui lòng mang theo CCCD và lồng vận chuyển khi đến đón Bé Bông.'),
(UUID_TO_BIN(UUID()), @hs_mochi, NULL, '2026-12-16 14:30:00', NULL, 'CHO_BAN_GIAO', NULL, 'Hẹn chị Thảo Chi đến đón bé Mochi vào chiều thứ Tư.');

-- Báo cáo sau nhận nuôi (đủ 3 kỳ/bé cho 3 bé đã bàn giao = 9 kỳ)
-- Bé Miu Miu (khachhang - giao 2026-10-14):
--   Kỳ 1 (+30d = 2026-11-13): Đã nộp, đã xác nhận & đánh giá 5 sao
--   Kỳ 2 (+60d = 2026-12-13): ĐẾN HẠN HÔM NAY (chưa nộp -> hiện badge User!)
--   Kỳ 3 (+90d = 2027-01-12): Chưa đến hạn
-- Bé Vàng Ơi (minhanh - giao 2026-10-04):
--   Kỳ 1 (+30d = 2026-11-03): Đã nộp, đã xác nhận & đánh giá 5 sao
--   Kỳ 2 (+60d = 2026-12-03): Đã nộp (2026-12-11) CHỜ QUẢN LÝ ĐÁNH GIÁ -> hiện badge Admin + in đậm lên đầu bảng!
--   Kỳ 3 (+90d = 2027-01-02): Chưa đến hạn
-- Bé Xù (hoangnam - giao 2026-09-04):
--   Cả 3 kỳ đều đã nộp, đã xác nhận & đánh giá 5 sao!
SET @bc_miu_1 := UUID_TO_BIN('9d068b1c-c5fa-4d50-b20a-aabb5bb5f2a4');
SET @bc_miu_2 := UUID_TO_BIN('1b0f99cf-8041-4d00-a262-01f36dd73533');
SET @bc_miu_3 := UUID_TO_BIN('ac198144-c0e1-49c7-b6df-80ad2acb5dfc');
SET @bc_vang_1 := UUID_TO_BIN('792bf10e-bff9-4549-8e42-56a4daa4af5f');
SET @bc_vang_2 := UUID_TO_BIN('f1ceecea-2eef-4b3b-97f8-4c95e431d1ab');
SET @bc_vang_3 := UUID_TO_BIN('aedbb530-4ab4-499b-9bf9-9a2150ef68c5');
SET @bc_xu_1 := UUID_TO_BIN('50869ad0-b801-4509-bbf8-a9a0091d5f86');
SET @bc_xu_2 := UUID_TO_BIN('b701f2b5-e40c-45ce-9e1f-93686450582a');
SET @bc_xu_3 := UUID_TO_BIN('9133b3b6-2b75-437a-8838-7f71186180f7');

INSERT INTO bao_cao (id, ho_so_nhan_nuoi_id, lan_bao_cao, han_bao_cao, ngay_nop, can_nang, tinh_trang_suc_khoe, tinh_trang_an_uong, tinh_trang_sinh_hoat, tinh_trang_benh_ly, noi_dung_cham_soc, ghi_chu, da_khoa, ngay_xac_nhan, nguoi_xac_nhan_id) VALUES
(@bc_miu_1, @hs_miumiu, 1, '2026-11-13 10:00:00', '2026-11-13 18:20:00', 4.10, 'BINH_THUONG', 'Ăn hạt Royal Canin và pate rất ngon miệng', 'Chơi đùa vui vẻ, ngủ đúng giờ, đi vệ sinh đúng khay cát', 'Không có', 'Sau 1 tháng về nhà mới, Miu Miu đã quen hoàn toàn với mọi người, tăng 200g và lông mượt hơn nhiều.', 'Bé rất thích phơi nắng buổi sáng.', 0, '2026-11-14 09:00:00', @u_quanly),
(@bc_miu_2, @hs_miumiu, 2, '2026-12-13 10:00:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL),
(@bc_miu_3, @hs_miumiu, 3, '2027-01-12 10:00:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL),

(@bc_vang_1, @hs_vangoi, 1, '2026-11-03 15:00:00', '2026-11-03 19:00:00', 11.60, 'BINH_THUONG', 'Ăn ngày 2 bữa hạt trộn ức gà luộc', 'Chạy nhảy khỏe mạnh ngoài sân, biết bắt tay', 'Không có', 'Vàng Ơi hòa nhập cực nhanh, tối nào cũng ra cổng đón chủ đi làm về.', NULL, 0, '2026-11-04 08:45:00', @u_quanly),
(@bc_vang_2, @hs_vangoi, 2, '2026-12-03 15:00:00', '2026-12-11 20:15:00', 12.10, 'BINH_THUONG', 'Ăn khỏe, uống đủ nước, mới tẩy giun định kỳ', 'Rất hoạt bát, thích đi dạo biển mỗi cuối tuần', 'Không có', 'Tháng thứ 2 bé tăng cân đều, lông vàng bóng mượt, vừa tắm spa cắt móng xong.', 'Xin lỗi trung tâm vì đợt rồi nhà mình bận nên gửi trễ vài ngày ạ.', 0, NULL, NULL),
(@bc_vang_3, @hs_vangoi, 3, '2027-01-02 15:00:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL),

(@bc_xu_1, @hs_xu, 1, '2026-10-04 10:00:00', '2026-10-04 16:00:00', 5.50, 'BINH_THUONG', 'Ăn hạt mềm ngâm nước ấm rất đều', 'Ngủ ngon, đi dạo nhẹ quanh nhà mỗi chiều', 'Không có', 'Bé Xù đã quen giường mới, rất ngoan và quấn chủ.', NULL, 0, '2026-10-05 09:00:00', @u_quanly),
(@bc_xu_2, @hs_xu, 2, '2026-11-03 10:00:00', '2026-11-03 17:30:00', 5.60, 'BINH_THUONG', 'Ăn tốt, bổ sung dầu cá Omega-3 hằng ngày', 'Tinh thần vui vẻ, lông trắng sạch sẽ', 'Không có', 'Đã đưa bé đi kiểm tra răng miệng định kỳ tại phòng khám, bác sĩ khen chăm tốt.', NULL, 0, '2026-11-04 10:00:00', @u_quanly),
(@bc_xu_3, @hs_xu, 3, '2026-12-03 10:00:00', '2026-12-03 19:45:00', 5.65, 'BINH_THUONG', 'Ăn uống ổn định, duy trì cân nặng lý tưởng', 'Khỏe mạnh, hạnh phúc cùng gia đình', 'Không có', 'Hoàn thành 90 ngày đồng hành cùng PetUp, cảm ơn trung tâm đã kết nối gia đình mình với bé Xù!', NULL, 0, '2026-12-04 09:30:00', @u_quanly);

INSERT INTO hinh_anh_bao_cao (id, bao_cao_id, duong_dan_anh, thu_tu) VALUES
(UUID_TO_BIN(UUID()), @bc_miu_1, 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=900&q=85', 1),
(UUID_TO_BIN(UUID()), @bc_miu_1, 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=85', 2),
(UUID_TO_BIN(UUID()), @bc_vang_1, 'https://images.unsplash.com/photo-1561037404-61cd46aa615b?auto=format&fit=crop&w=900&q=85', 1),
(UUID_TO_BIN(UUID()), @bc_vang_2, 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=85', 1),
(UUID_TO_BIN(UUID()), @bc_vang_2, 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=85', 2),
(UUID_TO_BIN(UUID()), @bc_xu_1, 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=85', 1),
(UUID_TO_BIN(UUID()), @bc_xu_2, 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=900&q=85', 1),
(UUID_TO_BIN(UUID()), @bc_xu_3, 'https://images.unsplash.com/photo-1591160690555-5debfba289f0?auto=format&fit=crop&w=900&q=85', 1);

INSERT INTO danh_gia_bao_cao (id, bao_cao_id, nguoi_nhan_xet_id, so_sao, nhan_xet, ngay_danh_gia) VALUES
(UUID_TO_BIN(UUID()), @bc_miu_1, @u_quanly, 5, 'Cảm ơn chị Thu Hà đã chăm sóc Miu Miu rất chu đáo, bé tăng cân và rất tươi tắn!', '2026-11-14 09:00:00'),
(UUID_TO_BIN(UUID()), @bc_vang_1, @u_quanly, 5, 'Vàng Ơi nhìn rất khỏe mạnh và vui vẻ, cảm ơn gia đình chị Minh Anh nhiều ạ.', '2026-11-04 08:45:00'),
(UUID_TO_BIN(UUID()), @bc_xu_1, @u_quanly, 5, 'Bé Xù thích nghi rất nhanh, cảm ơn anh Hoàng Nam đã luôn tận tâm chăm bé.', '2026-10-05 09:00:00'),
(UUID_TO_BIN(UUID()), @bc_xu_2, @u_quanly, 5, 'Chế độ dinh dưỡng và theo dõi nha khoa rất khoa học, 5 sao cho gia đình!', '2026-11-04 10:00:00'),
(UUID_TO_BIN(UUID()), @bc_xu_3, @u_quanly, 5, 'Chúc mừng gia đình và bé Xù hoàn tất 3 kỳ báo cáo sau nhận nuôi thật viên mãn!', '2026-12-04 09:30:00');

-- ============================================================================
-- 9. DANH MỤC SẢN PHẨM & NHÀ CUNG CẤP
-- ============================================================================
SET @dm_cho := UUID_TO_BIN('95368120-fe7d-4243-8772-37312bd45cd9');
SET @dm_meo := UUID_TO_BIN('45c6385b-0327-43ae-a323-f9ada6e5fffb');
SET @dm_yte := UUID_TO_BIN('7c13bde1-2b85-405d-9d97-b654887aa8f5');
SET @dm_phukien := UUID_TO_BIN('038c3005-9f15-418c-b5de-91d22a6a2070');
SET @dm_cat := UUID_TO_BIN('c6f73095-ce22-4d17-a64d-b403b1089e83');
SET @dm_dinhduong := UUID_TO_BIN('202af08d-f4c3-4b7c-b6ae-9bafd314ac05');

INSERT INTO danh_muc_san_pham (id, ten_danh_muc, mo_ta, trang_thai) VALUES
(@dm_cho, 'Thức ăn cho chó', 'Hạt khô dinh dưỡng, pate, bánh thưởng chính hãng dành cho chó con và chó trưởng thành.', 1),
(@dm_meo, 'Thức ăn cho mèo', 'Hạt dinh dưỡng, pate thịt thật, súp thưởng hỗ trợ tiêu hóa và giảm búi lông cho mèo.', 1),
(@dm_yte, 'Y tế & Vệ sinh', 'Sữa tắm thảo dược, trị ve rận, nhỏ gáy ký sinh trùng, vệ sinh tai mắt an toàn.', 1),
(@dm_phukien, 'Phụ kiện & Đồ chơi', 'Vòng cổ, dây dắt, bát ăn inox, đồ chơi gặm sạch răng và cần câu mèo.', 1),
(@dm_cat, 'Cát vệ sinh & Chuồng trại', 'Cát đậu nành, cát bentonite khử mùi, khay vệ sinh và lồng vận chuyển thú cưng.', 1),
(@dm_dinhduong, 'Dinh dưỡng & Bổ sung', 'Gel dinh dưỡng, dầu cá hồi Omega-3, men tiêu hóa và vitamin tăng đề kháng.', 1);

SET @ncc_rc := UUID_TO_BIN('98102a15-9519-4e4d-99a1-1918d2faa3d8');
SET @ncc_marpha := UUID_TO_BIN('3b76397f-8ccd-4f14-a623-23c98330ea31');
SET @ncc_petfood := UUID_TO_BIN('05c0e0b5-bbd5-454f-b766-c01a4c9af1f8');
SET @ncc_paws := UUID_TO_BIN('8e3fd43f-faef-48f7-bd23-26050db3667f');
SET @ncc_minhtam := UUID_TO_BIN('0c1c6958-d874-43aa-a91c-c8ba1ad31982');

INSERT INTO nha_cung_cap (id, ten_nha_cung_cap, nguoi_dai_dien, so_dien_thoai, email, dia_chi, ghi_chu, trang_thai) VALUES
(@ncc_rc, 'Công ty TNHH Royal Canin Việt Nam', 'Nguyễn Văn Hùng', '0905123888', 'kinhdoanh@royalcanin.vn', '112 Nguyễn Văn Linh, Hải Châu, Đà Nẵng', 'Đối tác chính hãng cung cấp hạt dinh dưỡng chó mèo, giao hàng định kỳ thứ Hai hằng tuần.', 1),
(@ncc_marpha, 'Công ty CP Dược Thú Y Marphavet', 'Phạm Minh Trí', '0913456789', 'sales@marphavet.com', '45 Trường Chinh, Cẩm Lệ, Đà Nẵng', 'Cung cấp sữa tắm đặc trị, thuốc nhỏ gáy ve rận và sản phẩm chăm sóc y tế.', 1),
(@ncc_petfood, 'Nhà Phân Phối PetFood Miền Trung', 'Lê Thị Thanh Tâm', '0935789456', 'order@petfoodmt.vn', '210 Ngô Quyền, Sơn Trà, Đà Nẵng', 'Chuyên phân phối sỉ pate Ciao, Whiskas, cát đậu nành và thực phẩm bổ sung.', 1),
(@ncc_paws, 'Xưởng Phụ Kiện Happy Paws Đà Nẵng', 'Trần Quốc Khánh', '0977654321', 'happypaws.dn@gmail.com', '88 Tôn Đức Thắng, Liên Chiểu, Đà Nẵng', 'Sản xuất và cung cấp lồng vận chuyển, nệm ngủ, dây dắt và đồ chơi thú cưng.', 1),
(@ncc_minhtam, 'Công ty TNHH Thiết Bị Thú Y Minh Tâm', 'Đỗ Minh Tâm', '0988112200', 'contact@minhtamvet.vn', '15 Hàm Nghi, Thanh Khê, Đà Nẵng', 'Tạm ngừng nhập hàng từ quý 4/2026.', 0);

-- ============================================================================
-- 10. SẢN PHẨM CỬA HÀNG (16 sản phẩm thật, ảnh đẹp, giá & tồn kho thực tế)
-- ============================================================================
SET @sp_1 := UUID_TO_BIN('99b93b02-5336-49cc-8bad-4c1fe8067eaa');
SET @sp_2 := UUID_TO_BIN('1ffa9b0a-9f07-4b74-9da6-8d3eaf2e5599');
SET @sp_3 := UUID_TO_BIN('cf38da93-98d6-40ac-b53b-71446ed6e8b1');
SET @sp_4 := UUID_TO_BIN('33d9ba06-88e9-471e-b623-4538330e7b0e');
SET @sp_5 := UUID_TO_BIN('5d4778d4-dabd-4249-9231-766fe16a66c5');
SET @sp_6 := UUID_TO_BIN('7434d67a-ec10-4ab6-8a7c-53a5fc6f506d');
SET @sp_7 := UUID_TO_BIN('7014b654-3651-4cde-858c-a4b260003cd2');
SET @sp_8 := UUID_TO_BIN('647aee5d-33b4-4403-93b0-1d0bf4c6868f');
SET @sp_9 := UUID_TO_BIN('39e5c66e-7512-4f32-9d79-ac1b5bc95fa9');
SET @sp_10 := UUID_TO_BIN('c7ea4477-238a-49e7-8f35-09c9dfba8a09');
SET @sp_11 := UUID_TO_BIN('910e4a26-422e-48af-a1c2-24e2b54e29d3');
SET @sp_12 := UUID_TO_BIN('5a1a2d83-0e83-4a76-a323-532a6278760b');
SET @sp_13 := UUID_TO_BIN('e74a5e94-91ba-4e00-9183-aaf1736612c0');
SET @sp_14 := UUID_TO_BIN('a10519c0-f95b-4105-9798-3377b7d39f9f');
SET @sp_15 := UUID_TO_BIN('90b196a9-d423-449e-bd49-9a4923de0604');
SET @sp_16 := UUID_TO_BIN('e8c8b102-296d-4e4d-a9ec-0e43d6d6ae8c');

INSERT INTO san_pham (id, danh_muc_id, ten_san_pham, mo_ta, thuong_hieu, xuat_xu, gia_von, gia_ban, phan_tram_giam, so_luong_ton, don_vi_tinh, trang_thai, duong_dan_anh, ngay_tao, ngay_cap_nhat) VALUES
(@sp_1, @dm_cho, 'Hạt Cho Chó Royal Canin Mini Adult (2kg)', 'Công thức dinh dưỡng cân bằng dành cho chó giống nhỏ trưởng thành (1-10kg), bổ sung EPA-DHA giúp lông bóng mượt và duy trì cân nặng lý tưởng.', 'Royal Canin', 'Pháp', 245000.00, 340000.00, 10.00, 42, 'Túi', 'DANG_BAN', 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=85', '2026-09-01 08:00:00', '2026-12-10 08:00:00'),
(@sp_2, @dm_cho, 'Hạt Cho Chó Con Royal Canin Mini Puppy (2kg)', 'Hỗ trợ hệ miễn dịch tự nhiên và tiêu hóa khỏe mạnh cho chó con từ 2 đến 10 tháng tuổi với phức hợp chất chống oxy hóa và prebiotic.', 'Royal Canin', 'Pháp', 260000.00, 365000.00, 0.00, 28, 'Túi', 'DANG_BAN', 'https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=800&q=85', '2026-09-05 08:00:00', '2026-12-10 08:00:00'),
(@sp_3, @dm_cho, 'Pate Thịt Bò & Rau Củ Pedigree (130g)', 'Pate mềm thơm ngon giàu protein, vitamin E và chất xơ tự nhiên, kích thích vị giác cho chó kén ăn.', 'Pedigree', 'Thái Lan', 16000.00, 25000.00, 0.00, 65, 'Gói', 'DANG_BAN', 'https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?auto=format&fit=crop&w=800&q=85', '2026-09-10 08:00:00', '2026-12-10 08:00:00'),
(@sp_4, @dm_cho, 'Xương Gặm Sạch Răng Orgo Vị Bạc Hà (90g)', 'Giúp làm sạch mảng bám cao răng, giảm mùi hôi miệng và rèn luyện cơ hàm cho chó mọi lứa tuổi.', 'Orgo', 'Hàn Quốc', 38000.00, 58000.00, 15.00, 34, 'Gói', 'DANG_BAN', 'https://images.unsplash.com/photo-1582798358481-d199fb7347bb?auto=format&fit=crop&w=800&q=85', '2026-09-12 08:00:00', '2026-12-10 08:00:00'),
(@sp_5, @dm_meo, 'Hạt Cho Mèo Royal Canin Indoor 27 (2kg)', 'Giảm mùi hôi phân lên đến 60%, hạn chế búi lông và kiểm soát cân nặng cho mèo sống trong nhà từ 1 đến 7 tuổi.', 'Royal Canin', 'Pháp', 295000.00, 415000.00, 10.00, 36, 'Túi', 'DANG_BAN', 'https://images.unsplash.com/photo-1623387641068-6a7f1312f38b?auto=format&fit=crop&w=800&q=85', '2026-09-15 08:00:00', '2026-12-10 08:00:00'),
(@sp_6, @dm_meo, 'Hạt Cho Mèo Con Royal Canin Kitten (2kg)', 'Hạt nhỏ dễ nhai giàu DHA, canxi và lợi khuẩn đường ruột giúp mèo con phát triển toàn diện giai đoạn 4-12 tháng.', 'Royal Canin', 'Pháp', 310000.00, 435000.00, 0.00, 22, 'Túi', 'DANG_BAN', 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=85', '2026-09-18 08:00:00', '2026-12-10 08:00:00'),
(@sp_7, @dm_meo, 'Súp Thưởng Cho Mèo Ciao Churu Cá Ngừ (4 Tuýp)', 'Súp thưởng Nhật Bản làm từ thịt cá ngừ tươi, bổ sung trà xanh khử mùi và cung cấp nước cho mèo.', 'Inaba Ciao', 'Nhật Bản', 32000.00, 48000.00, 0.00, 80, 'Gói', 'DANG_BAN', 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=800&q=85', '2026-09-20 08:00:00', '2026-12-10 08:00:00'),
(@sp_8, @dm_meo, 'Pate Mèo Nekko Cá Ngừ Phô Mai (70g)', 'Thịt cá ngừ mềm mịn kết hợp phô mai thơm béo, giàu taurine tốt cho tim mạch và thị lực của mèo.', 'Nekko', 'Thái Lan', 13000.00, 20000.00, 0.00, 95, 'Gói', 'DANG_BAN', 'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=800&q=85', '2026-09-22 08:00:00', '2026-12-10 08:00:00'),
(@sp_9, @dm_yte, 'Sữa Tắm Trị Ve Rận Hantox For Dog (200ml)', 'Làm sạch sâu, khử mùi hôi lông và hỗ trợ loại bỏ ve, rận, bọ chét an toàn cho da nhạy cảm.', 'Hanvet', 'Việt Nam', 48000.00, 75000.00, 0.00, 38, 'Chai', 'DANG_BAN', 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=800&q=85', '2026-09-25 08:00:00', '2026-12-10 08:00:00'),
(@sp_10, @dm_yte, 'Sữa Tắm Thảo Dược SOS Dưỡng Lông Mềm Mượt (530ml)', 'Chiết xuất thảo dược dịu nhẹ giúp lông bồng bềnh, giảm rụng lông và lưu hương thơm tự nhiên đến 7 ngày.', 'SOS', 'Đài Loan', 92000.00, 145000.00, 15.00, 26, 'Chai', 'DANG_BAN', 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=800&q=85', '2026-09-28 08:00:00', '2026-12-10 08:00:00'),
(@sp_11, @dm_yte, 'Thuốc Nhỏ Gáy Trị Ve Rận Frontline Plus (1 Tuýp)', 'Bảo vệ thú cưng khỏi bọ chét, ve chó và trứng ký sinh suốt 30 ngày chỉ với 1 lần nhỏ gáy.', 'Boehringer Ingelheim', 'Pháp', 135000.00, 195000.00, 0.00, 6, 'Tuýp', 'DANG_BAN', 'https://images.unsplash.com/photo-1581888227599-779811939961?auto=format&fit=crop&w=800&q=85', '2026-10-01 08:00:00', '2026-12-10 08:00:00'),
(@sp_12, @dm_phukien, 'Bộ Dây Dắt Yếm Đệm Êm Chống Giật Cho Chó', 'Chất liệu vải lưới thoáng khí kết hợp phản quang ban đêm, dễ điều chỉnh kích thước từ 3-15kg.', 'Happy Paws', 'Việt Nam', 85000.00, 145000.00, 10.00, 24, 'Bộ', 'DANG_BAN', 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=800&q=85', '2026-10-03 08:00:00', '2026-12-10 08:00:00'),
(@sp_13, @dm_phukien, 'Bát Ăn Đôi Inox Chống Trượt Kèm Bình Nước Tự Động', 'Thiết kế nghiêng 15 độ bảo vệ đốt sống cổ cho chó mèo, khay inox tháo rời dễ vệ sinh.', 'PetKit', 'Trung Quốc', 110000.00, 185000.00, 20.00, 19, 'Bộ', 'DANG_BAN', 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=800&q=85', '2026-10-06 08:00:00', '2026-12-10 08:00:00'),
(@sp_14, @dm_cat, 'Cát Đậu Nành Vệ Sinh Mèo Cature Hương Trà Xanh (6L)', 'Vón cục nhanh trong 2 giây, không bụi, khử mùi tự nhiên và có thể xả trực tiếp xuống bồn cầu an toàn.', 'Cature', 'Trung Quốc', 78000.00, 125000.00, 0.00, 48, 'Túi', 'DANG_BAN', 'https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=800&q=85', '2026-10-10 08:00:00', '2026-12-10 08:00:00'),
(@sp_15, @dm_cat, 'Lồng Vận Chuyển Hàng Không Size M Cho Chó Mèo', 'Nhựa PP nguyên sinh chịu lực cao, cửa thép khóa chốt an toàn, thoáng khí 4 mặt cho bé dưới 10kg.', 'Happy Paws', 'Việt Nam', 220000.00, 350000.00, 10.00, 4, 'Cái', 'DANG_BAN', 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=85', '2026-10-12 08:00:00', '2026-12-10 08:00:00'),
(@sp_16, @dm_dinhduong, 'Gel Dinh Dưỡng Virbac Nutri-Plus Gel (120.5g)', 'Cung cấp năng lượng tức thì, vitamin và khoáng chất cho chó mèo biếng ăn, mới ốm dậy hoặc đang phục hồi sau phẫu thuật.', 'Virbac', 'Pháp', 185000.00, 265000.00, 0.00, 0, 'Tuýp', 'HET_HANG', 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=800&q=85', '2026-10-15 08:00:00', '2026-12-12 08:00:00');

-- ============================================================================
-- 11. PHIẾU NHẬP KHO & CHI TIẾT PHIẾU NHẬP (Nối trực tiếp nha_cung_cap_id)
-- ============================================================================
SET @pn_1 := UUID_TO_BIN('229db6ad-ada2-4a03-a6b0-f009678e346b');
SET @pn_2 := UUID_TO_BIN('2f1f3774-11c3-4deb-a38d-27f54c722bdb');
SET @pn_3 := UUID_TO_BIN('43cc4b12-54a0-4a4e-a39a-e69a70cd8b19');
SET @pn_4 := UUID_TO_BIN('32190b7c-742c-4fa8-ab13-bf40b273558f');
SET @pn_5 := UUID_TO_BIN('60f63e3b-4583-4748-8c55-42315069b10d');

INSERT INTO phieu_nhap (id, nhan_vien_id, nha_cung_cap_id, ngay_nhap, tong_tien, trang_thai, ghi_chu) VALUES
(@pn_1, @u_nhanvien, @ncc_rc, '2026-10-18 09:00:00', 22850000.00, 'DA_HOAN_THANH', 'Nhập lô hạt Royal Canin tháng 10'),
(@pn_2, @u_nhanvien, @ncc_marpha, '2026-10-25 14:30:00', 6090000.00, 'DA_HOAN_THANH', 'Nhập sữa tắm và nhỏ gáy phòng ký sinh trùng'),
(@pn_3, @u_quanly, @ncc_petfood, '2026-11-10 10:15:00', 8740000.00, 'DA_HOAN_THANH', 'Nhập bổ sung pate, súp thưởng và cát đậu nành'),
(@pn_4, @u_nhanvien, @ncc_paws, '2026-11-22 15:00:00', 6330000.00, 'DA_HOAN_THANH', 'Nhập phụ kiện dây dắt, bát ăn và lồng vận chuyển'),
(@pn_5, @u_nhanvien, @ncc_rc, '2026-12-08 09:45:00', 11250000.00, 'DA_HOAN_THANH', 'Nhập bổ sung hàng bán chạy cuối năm');

INSERT INTO chi_tiet_phieu_nhap (id, phieu_nhap_id, san_pham_id, so_luong, don_gia_nhap) VALUES
(UUID_TO_BIN(UUID()), @pn_1, @sp_1, 30, 245000.00),
(UUID_TO_BIN(UUID()), @pn_1, @sp_2, 20, 260000.00),
(UUID_TO_BIN(UUID()), @pn_1, @sp_5, 20, 295000.00),
(UUID_TO_BIN(UUID()), @pn_1, @sp_6, 15, 310000.00),

(UUID_TO_BIN(UUID()), @pn_2, @sp_9, 40, 48000.00),
(UUID_TO_BIN(UUID()), @pn_2, @sp_10, 30, 92000.00),
(UUID_TO_BIN(UUID()), @pn_2, @sp_11, 10, 135000.00),

(UUID_TO_BIN(UUID()), @pn_3, @sp_3, 70, 16000.00),
(UUID_TO_BIN(UUID()), @pn_3, @sp_7, 80, 32000.00),
(UUID_TO_BIN(UUID()), @pn_3, @sp_8, 100, 13000.00),
(UUID_TO_BIN(UUID()), @pn_3, @sp_14, 50, 78000.00),

(UUID_TO_BIN(UUID()), @pn_4, @sp_12, 25, 85000.00),
(UUID_TO_BIN(UUID()), @pn_4, @sp_13, 20, 110000.00),
(UUID_TO_BIN(UUID()), @pn_4, @sp_15, 10, 220000.00),

(UUID_TO_BIN(UUID()), @pn_5, @sp_1, 20, 245000.00),
(UUID_TO_BIN(UUID()), @pn_5, @sp_5, 20, 295000.00),
(UUID_TO_BIN(UUID()), @pn_5, @sp_4, 10, 45000.00);

-- Đồng bộ chính xác 100% tong_tien của từng phieu_nhap theo chi_tiet_phieu_nhap
UPDATE phieu_nhap p
SET p.tong_tien = (
    SELECT COALESCE(SUM(ct.so_luong * ct.don_gia_nhap), 0)
    FROM chi_tiet_phieu_nhap ct
    WHERE ct.phieu_nhap_id = p.id
);

-- ============================================================================
-- 12. ĐƠN HÀNG & CHI TIẾT ĐƠN HÀNG (9 đơn đủ mọi trạng thái & luồng)
-- ============================================================================
SET @dh_1 := UUID_TO_BIN('a9504fd1-427d-4479-896a-21058f3e5238');
SET @dh_2 := UUID_TO_BIN('ee135ddb-6a07-47de-889b-8610c20c33f6');
SET @dh_3 := UUID_TO_BIN('b86a1956-f590-4b50-95ed-f2e18ea45141');
SET @dh_4 := UUID_TO_BIN('7b331738-e59c-463b-b552-8c36ac2c4476');
SET @dh_5 := UUID_TO_BIN('f358daa0-a611-4c94-8de9-cfcd4f536c43');
SET @dh_6 := UUID_TO_BIN('bc84f8b9-af0b-4419-a945-b0e88144eff8');
SET @dh_7 := UUID_TO_BIN('d116c627-4cc7-4207-bf2a-01c10c5c742d');
SET @dh_8 := UUID_TO_BIN('a9c89b20-67bd-4bdf-9c4d-b2cc9d2bcbae');
SET @dh_9 := UUID_TO_BIN('4584a695-cc04-4c5f-b475-97b9cca97aab');

INSERT INTO don_hang (id, nguoi_dung_id, ho_so_nhan_nuoi_id, ngay_dat, tong_tien, phuong_thuc_thanh_toan, trang_thai_thanh_toan, thoi_gian_thanh_toan, khach_da_chuyen_khoan, phuong_thuc_nhan, loai_don_hang, dia_chi_giao_hang, trang_thai, ghi_chu, anh_minh_chung_giao_hang) VALUES
-- 2 đơn CHO_XAC_NHAN (hiển thị badge + in đậm đầu bảng Quản Lý Đơn Hàng bên Admin)
(@dh_1, @u_thaochi, NULL, '2026-12-13 09:20:00', 623500.00, 'VN_PAY', 'DA_THANH_TOAN', '2026-12-13 09:20:00', 1, 'GIAO_HANG_TAN_NOI', 'DON_LE', '64 Điện Biên Phủ, Thanh Khê, Đà Nẵng', 'CHO_XAC_NHAN', 'Người nhận: Trần Thảo Chi - SĐT: 0935334455 | [Thanh toán NCB thành công]', NULL),
(@dh_2, @u_quocbao, NULL, '2026-12-13 10:05:00', 451000.00, 'TIEN_MAT', 'CHUA_THANH_TOAN', NULL, 0, 'GIAO_HANG_TAN_NOI', 'DON_LE', '19 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng', 'CHO_XAC_NHAN', 'Người nhận: Đặng Quốc Bảo - SĐT: 0987445566 | Ghi chú: Giao giờ hành chính', NULL),

-- 2 đơn DANG_CHUAN_BI (1 đơn của khachhang -> hiện badge + in đậm đầu bảng bên User!)
(@dh_3, @u_khachhang, @hs_bong, '2026-12-12 16:30:00', 621000.00, 'VN_PAY', 'DA_THANH_TOAN', '2026-12-12 16:30:00', 1, 'NHAN_TAI_CUA_HANG', 'MUA_KEM_NHAN_NUOI', 'Trung tâm Cứu trợ & Cửa hàng PetUp Đà Nẵng (Quận Sơn Trà, TP. Đà Nẵng)', 'DANG_CHUAN_BI', 'Mua kèm đồ dùng đón Bé Bông | [Thanh toán NCB thành công]', NULL),
(@dh_4, @u_lanphuong, NULL, '2026-12-12 11:15:00', 518500.00, 'VN_PAY', 'DA_THANH_TOAN', '2026-12-12 11:15:00', 1, 'GIAO_HANG_TAN_NOI', 'DON_LE', '82 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng', 'DANG_CHUAN_BI', 'Người nhận: Võ Lan Phương - SĐT: 0978556677 | [Thanh toán NCB thành công]', NULL),

-- 1 đơn DANG_GIAO
(@dh_5, @u_minhanh, NULL, '2026-12-11 14:20:00', 485000.00, 'TIEN_MAT', 'CHUA_THANH_TOAN', NULL, 0, 'GIAO_HANG_TAN_NOI', 'DON_LE', '125 Bạch Đằng, Hải Châu, Đà Nẵng', 'DANG_GIAO', 'Người nhận: Phạm Minh Anh - SĐT: 0905112233', NULL),

-- 3 đơn DA_GIAO (tạo số liệu doanh thu thật đẹp cho Dashboard & Báo cáo)
(@dh_6, @u_khachhang, @hs_miumiu, '2026-10-14 09:45:00', 595500.00, 'VN_PAY', 'DA_THANH_TOAN', '2026-10-14 09:45:00', 1, 'NHAN_TAI_CUA_HANG', 'MUA_KEM_NHAN_NUOI', 'Trung tâm Cứu trợ & Cửa hàng PetUp Đà Nẵng (Quận Sơn Trà, TP. Đà Nẵng)', 'DA_GIAO', 'Nhận cùng bé Miu Miu tại trung tâm | [Thanh toán NCB thành công]', 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=800&q=80'),
(@dh_7, @u_hoangnam, NULL, '2026-11-18 10:30:00', 796000.00, 'VN_PAY', 'DA_THANH_TOAN', '2026-11-18 10:30:00', 1, 'GIAO_HANG_TAN_NOI', 'DON_LE', '28 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng', 'DA_GIAO', 'Người nhận: Nguyễn Hoàng Nam - SĐT: 0914223344 | [Thanh toán NCB thành công]', 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80'),
(@dh_8, @u_minhanh, NULL, '2026-12-02 15:10:00', 560000.00, 'TIEN_MAT', 'DA_THANH_TOAN', '2026-12-03 10:00:00', 0, 'GIAO_HANG_TAN_NOI', 'DON_LE', '125 Bạch Đằng, Hải Châu, Đà Nẵng', 'DA_GIAO', 'Người nhận: Phạm Minh Anh - SĐT: 0905112233', 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80'),

-- 1 đơn DA_HUY
(@dh_9, @u_quocbao, NULL, '2026-12-05 18:00:00', 315000.00, 'TIEN_MAT', 'CHUA_THANH_TOAN', NULL, 0, 'GIAO_HANG_TAN_NOI', 'DON_LE', '19 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng', 'DA_HUY', 'Khách đặt nhầm kích thước lồng vận chuyển, đã hoàn tồn kho.', NULL);

INSERT INTO chi_tiet_don_hang (id, don_hang_id, san_pham_id, so_luong, gia_goc, phan_tram_giam, don_gia) VALUES
-- DH 1: 1 x RC Indoor (373500) + 2 x Cát đậu nành (125000) = 623500
(UUID_TO_BIN(UUID()), @dh_1, @sp_5, 1, 415000.00, 10.00, 373500.00),
(UUID_TO_BIN(UUID()), @dh_1, @sp_14, 2, 125000.00, 0.00, 125000.00),

-- DH 2: 1 x RC Mini Adult (306000) + 1 x Sữa tắm Hantox (75000) + 1 x Pate bò (25000*2=50000 -> wait 306000+75000+70000? Let's make exact: 306000 + 75000 + 3*25000? = 456000. Let's use 1 x sp_1 (306000) + 1 x sp_12 (130500) -> 436500; let's match exact 451000: 1 x sp_1 (306000) + 1 x sp_9 (75000) + 1 x sp_8? Better: 1 x sp_1 (306000) + 1 x sp_12 (130500) -> let's update tong_tien accurately below!)
(UUID_TO_BIN(UUID()), @dh_2, @sp_1, 1, 340000.00, 10.00, 306000.00),
(UUID_TO_BIN(UUID()), @dh_2, @sp_12, 1, 145000.00, 10.00, 130500.00),

-- DH 3 (Mua kèm Bé Bông): 1 x RC Mini Adult (306000) + 1 x Lồng vận chuyển (315000) = 621000
(UUID_TO_BIN(UUID()), @dh_3, @sp_1, 1, 340000.00, 10.00, 306000.00),
(UUID_TO_BIN(UUID()), @dh_3, @sp_15, 1, 350000.00, 10.00, 315000.00),

-- DH 4: 1 x RC Indoor (373500) + 1 x Bát đôi inox (148000) = 521500
(UUID_TO_BIN(UUID()), @dh_4, @sp_5, 1, 415000.00, 10.00, 373500.00),
(UUID_TO_BIN(UUID()), @dh_4, @sp_13, 1, 185000.00, 20.00, 148000.00),

-- DH 5: 1 x RC Mini Puppy (365000) + 4 x Pate bò (25000) + 1 x Pate Nekko (20000) = 485000
(UUID_TO_BIN(UUID()), @dh_5, @sp_2, 1, 365000.00, 0.00, 365000.00),
(UUID_TO_BIN(UUID()), @dh_5, @sp_3, 4, 25000.00, 0.00, 25000.00),
(UUID_TO_BIN(UUID()), @dh_5, @sp_8, 1, 20000.00, 0.00, 20000.00),

-- DH 6 (Mua kèm Miu Miu): 1 x RC Indoor (373500) + 1 x Cát đậu nành (125000) + 2 x Súp thưởng Ciao (48000) = 594500
(UUID_TO_BIN(UUID()), @dh_6, @sp_5, 1, 415000.00, 10.00, 373500.00),
(UUID_TO_BIN(UUID()), @dh_6, @sp_14, 1, 125000.00, 0.00, 125000.00),
(UUID_TO_BIN(UUID()), @dh_6, @sp_7, 2, 48000.00, 0.00, 48000.00),

-- DH 7: 2 x RC Mini Adult (306000) + 1 x Bát đôi inox (148000) + 2 x Pate Nekko (20000) = 800000
(UUID_TO_BIN(UUID()), @dh_7, @sp_1, 2, 340000.00, 10.00, 306000.00),
(UUID_TO_BIN(UUID()), @dh_7, @sp_13, 1, 185000.00, 20.00, 148000.00),
(UUID_TO_BIN(UUID()), @dh_7, @sp_8, 2, 20000.00, 0.00, 20000.00),

-- DH 8: 1 x RC Mini Puppy (365000) + 1 x Nhỏ gáy Frontline (195000) = 560000
(UUID_TO_BIN(UUID()), @dh_8, @sp_2, 1, 365000.00, 0.00, 365000.00),
(UUID_TO_BIN(UUID()), @dh_8, @sp_11, 1, 195000.00, 0.00, 195000.00),

-- DH 9: 1 x Lồng vận chuyển (315000)
(UUID_TO_BIN(UUID()), @dh_9, @sp_15, 1, 350000.00, 10.00, 315000.00);

-- Đồng bộ chính xác 100% tong_tien của từng don_hang theo chi_tiet_don_hang
UPDATE don_hang d
SET d.tong_tien = (
    SELECT COALESCE(SUM(ct.so_luong * ct.don_gia), 0)
    FROM chi_tiet_don_hang ct
    WHERE ct.don_hang_id = d.id
);

-- ============================================================================
-- 13. QUYÊN GÓP & ỦNG HỘ CỨU TRỢ (10 khoản: tiền & hiện vật)
-- ============================================================================
INSERT INTO don_ung_ho (id, nguoi_dung_id, ho_ten, so_dien_thoai, loai_ung_ho, so_tien, noi_dung_ung_ho, phuong_thuc, trang_thai, nguoi_xac_nhan_id, ngay_ung_ho, ghi_chu) VALUES
(UUID_TO_BIN(UUID()), @u_khachhang, 'Lê Thu Hà', '0905678123', 'TIEN', 1500000.00, 'Ủng hộ quỹ điều trị và tiêm phòng cho các bé tại trung tâm PetUp Đà Nẵng.', 'NCB', 'DA_XAC_NHAN', @u_quanly, '2026-10-15 10:20:00', '[Thanh toán quyên góp NCB thành công]'),
(UUID_TO_BIN(UUID()), @u_minhanh, 'Phạm Minh Anh', '0905112233', 'TIEN', 2000000.00, 'Gửi chút tấm lòng phụ trung tâm mua hạt và thuốc cho các bé mới cứu hộ.', 'NCB', 'DA_XAC_NHAN', @u_quanly, '2026-11-02 15:40:00', '[Thanh toán quyên góp NCB thành công]'),
(UUID_TO_BIN(UUID()), @u_hoangnam, 'Nguyễn Hoàng Nam', '0914223344', 'TIEN', 3000000.00, 'Chúc các bé sớm khỏe mạnh và tìm được mái ấm yêu thương!', 'CHUYEN_KHOAN', 'DA_XAC_NHAN', @u_quanly, '2026-11-12 09:10:00', 'Đã đối soát sao kê MB Bank'),
(UUID_TO_BIN(UUID()), NULL, 'Nhóm Tình Nguyện Yêu Thú Cưng Đà Nẵng', '0905998877', 'TIEN', 2500000.00, 'Đóng góp quỹ cứu trợ mùa mưa bão cho các bé chó mèo cơ nhỡ.', 'TIEN_MAT', 'DA_XAC_NHAN', @u_quanly, '2026-11-20 14:00:00', 'Trao trực tiếp tại văn phòng trung tâm'),
(UUID_TO_BIN(UUID()), @u_thaochi, 'Trần Thảo Chi', '0935334455', 'TIEN', 500000.00, 'Góp nhỏ mua pate cho bé Na nhanh hồi phục nhé!', 'NCB', 'DA_XAC_NHAN', @u_quanly, '2026-12-06 11:25:00', '[Thanh toán quyên góp NCB thành công]'),
(UUID_TO_BIN(UUID()), NULL, 'Nhà Hảo Tâm Ẩn Danh', NULL, 'TIEN', 1000000.00, 'Thương chúc đội ngũ cứu trợ PetUp nhiều sức khỏe.', 'NCB', 'DA_XAC_NHAN', @u_quanly, '2026-12-09 19:05:00', '[Thanh toán quyên góp NCB thành công]'),
(UUID_TO_BIN(UUID()), NULL, 'Phòng Khám Thú Y Hải Châu', '0914887766', 'HIEN_VAT', NULL, 'Ủng hộ 40kg hạt cho chó trưởng thành, 20 hộp pate mèo và 15 lọ sữa tắm thảo dược.', 'TRUC_TIEP', 'DA_XAC_NHAN', @u_quanly, '2026-12-01 10:30:00', 'Đã tiếp nhận và nhập kho cứu trợ'),
(UUID_TO_BIN(UUID()), @u_lanphuong, 'Võ Lan Phương', '0978556677', 'HIEN_VAT', NULL, 'Ủng hộ 10 tấm lót chuồng, 5 bát ăn inox và 6 túi cát đậu nành.', 'TRUC_TIEP', 'DA_XAC_NHAN', @u_quanly, '2026-12-10 16:15:00', 'Đã bàn giao cho nhân viên cứu trợ'),
(UUID_TO_BIN(UUID()), @u_quocbao, 'Đặng Quốc Bảo', '0987445566', 'TIEN', 500000.00, 'Ủng hộ chi phí khám chữa bệnh cho các bé mới tiếp nhận.', 'CHUYEN_KHOAN', 'CHO_XAC_NHAN', NULL, '2026-12-13 08:40:00', 'Chờ quản lý đối soát chuyển khoản'),
(UUID_TO_BIN(UUID()), NULL, 'CLB Sinh Viên Bách Khoa Đà Nẵng', '0935114477', 'HIEN_VAT', NULL, 'Đăng ký mang tặng 25kg hạt chó mèo và 20 khăn tắm cotton vào cuối tuần.', 'TRUC_TIEP', 'CHO_XAC_NHAN', NULL, '2026-12-13 10:15:00', 'Chờ tiếp nhận trực tiếp');
