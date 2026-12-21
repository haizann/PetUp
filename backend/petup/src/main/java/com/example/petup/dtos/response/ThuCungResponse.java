package com.example.petup.dtos.response;

import com.example.petup.enums.NhomTuoiThuCung;
import com.example.petup.enums.TrangThaiThuCung;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
public class ThuCungResponse {
    private UUID id;
    private String tenThuCung;
    private String loai;
    private String gioiTinh;
    private NhomTuoiThuCung nhomTuoi;
    private BigDecimal canNang;
    private String moTa;
    private String hinhAnh;
    private String diaChiCuuHo;
    private String nguonTiepNhan;
    private LocalDate ngayTiepNhan;
    private LocalDateTime ngayDangBai;
    private TrangThaiThuCung trangThai;
    private LocalDateTime ngayTao;
    private LocalDateTime ngayCapNhat;

    // Thông tin người nhận nuôi (nếu bé đã được bàn giao nhận nuôi)
    private UUID nguoiNhanNuoiId;
    private String tenNguoiNhanNuoi;
    private String sdtNguoiNhanNuoi;
    private String emailNguoiNhanNuoi;
    private String diaChiNguoiNhanNuoi;
    private LocalDateTime ngayBanGiao;

    // Thông tin xác nhận bé đã mất (từ báo cáo sau nhận nuôi hoặc hồ sơ y tế)
    private LocalDate ngayMat;
    private String lyDoMat;
    private String nguonXacNhanMat;
    private String tenNguoiXacNhanMat;
    private LocalDateTime ngayXacNhanMat;

    // Lịch sử tiêm chủng của thú cưng
    private List<MuiTiemTomTat> danhSachTiemChung;

    @Getter
    @Setter
    @Builder
    public static class MuiTiemTomTat {
        private UUID id;
        private UUID vacXinId;
        private String tenVacXin;
        private LocalDateTime ngayTiem;
        private String ghiChu;
    }
}
