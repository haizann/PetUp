package com.example.petup.dtos.request;

import com.example.petup.utils.ValidationUtils;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NhaCungCapRequest {

    @NotBlank(message = "Tên nhà cung cấp không được để trống")
    private String tenNhaCungCap;

    private String nguoiDaiDien;

    @Pattern(regexp = ValidationUtils.OPTIONAL_VN_PHONE_DTO_REGEX, message = "Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84)")
    private String soDienThoai;

    @Email(message = "Email không hợp lệ")
    private String email;

    private String diaChi;

    private String ghiChu;

    private Boolean trangThai;
}
