package com.example.petup.dtos.request;

import com.example.petup.enums.VaiTro;
import com.example.petup.utils.ValidationUtils;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class NguoiDungRequest {
    private String hoTen;

    @Pattern(regexp = ValidationUtils.OPTIONAL_VN_PHONE_DTO_REGEX, message = "Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84)")
    private String soDienThoai;
    private String diaChi;
    private LocalDate ngaySinh;
    private String gioiTinh;
    private VaiTro vaiTro;
    private Boolean trangThai;
    private String anhDaiDien;
}
