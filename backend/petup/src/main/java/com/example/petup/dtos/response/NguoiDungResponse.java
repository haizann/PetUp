package com.example.petup.dtos.response;

import com.example.petup.enums.VaiTro;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Builder
public class NguoiDungResponse {
    private UUID id;
    private String tenDangNhap;
    private String email;
    private String hoTen;
    private String soDienThoai;
    private String diaChi;
    private LocalDate ngaySinh;
    private String gioiTinh;
    private VaiTro vaiTro;
    private Boolean trangThai;
    private String anhDaiDien;
    private Boolean daLienKetGoogle;
    private String googleEmail;
    private String nhaCungCapDangNhap;
    private Boolean coMatKhau;
    private LocalDateTime ngayTao;
    private LocalDateTime ngayCapNhat;
}
