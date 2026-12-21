package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class NcbPaymentRequest {

    @NotBlank(message = "Vui lòng nhập số thẻ NCB")
    private String soThe;

    @NotBlank(message = "Vui lòng nhập tên chủ thẻ")
    private String tenChuThe;

    @NotBlank(message = "Vui lòng nhập ngày phát hành thẻ (MM/YY)")
    private String ngayPhatHanh;

    @NotBlank(message = "Vui lòng nhập mã xác thực OTP")
    private String maOtp;
}
