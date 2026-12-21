package com.example.petup.dtos.response;

import com.example.petup.enums.VaiTro;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@Builder
public class AuthResponse {

    private String accessToken;
    private String refreshToken;
    @Builder.Default
    private String tokenType = "Bearer";
    private UUID id;
    private UUID nguoiDungId;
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
}
