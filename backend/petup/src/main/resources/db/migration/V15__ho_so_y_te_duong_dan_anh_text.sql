-- Chuyển cột duong_dan_anh trong ho_so_y_te sang TEXT để lưu 1 hoặc nhiều ảnh khám sức khỏe
ALTER TABLE ho_so_y_te
    MODIFY COLUMN duong_dan_anh TEXT NULL;
