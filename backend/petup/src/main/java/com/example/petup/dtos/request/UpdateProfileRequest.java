package com.example.petup.dtos.request;

import com.example.petup.utils.ValidationUtils;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class UpdateProfileRequest {

    @NotBlank(message = "Họ tên không được để trống")
    @Size(min = 2, max = 100, message = "Họ tên phải từ 2 đến 100 ký tự")
    private String hoTen;

    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
    @Pattern(regexp = ValidationUtils.OPTIONAL_VN_PHONE_DTO_REGEX, message = "Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84)")
    private String soDienThoai;

    @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
    private String diaChi;

    private LocalDate ngaySinh;

    @Size(max = 20, message = "Giới tính không hợp lệ")
    private String gioiTinh;

    @Size(max = 500, message = "Đường dẫn ảnh đại diện quá dài")
    private String anhDaiDien;
}
