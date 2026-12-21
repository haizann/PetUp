package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ForgotPasswordRequest {

    @NotBlank(message = "Vui lòng nhập tên đăng nhập hoặc email")
    private String identifier;
}
