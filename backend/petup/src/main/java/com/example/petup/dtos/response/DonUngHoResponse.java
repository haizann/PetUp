package com.example.petup.dtos.response;

import com.example.petup.enums.TrangThaiUngHo;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Builder
public class DonUngHoResponse {
    private UUID id;
    private UUID nguoiDungId;
    private String hoTen;
    private String soDienThoai;
    private String loaiUngHo;
    private BigDecimal soTien;
    private String noiDungUngHo;
    private String phuongThuc;
    private TrangThaiUngHo trangThai;
    private UUID nguoiXacNhanId;
    private String tenNguoiXacNhan;
    private LocalDateTime ngayUngHo;
    private String ghiChu;
}
