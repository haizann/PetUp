package com.example.petup.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LienHeRequest {

    @NotBlank(message = "Vui lòng nhập họ và tên")
    @Size(max = 150, message = "Họ và tên tối đa 150 ký tự")
    private String hoTen;

    @NotBlank(message = "Vui lòng nhập email")
    @Email(message = "Email không đúng định dạng")
    @Size(max = 255, message = "Email tối đa 255 ký tự")
    private String email;

    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
    private String soDienThoai;

    @NotBlank(message = "Vui lòng nhập nội dung cần liên hệ")
    private String noiDung;
}
