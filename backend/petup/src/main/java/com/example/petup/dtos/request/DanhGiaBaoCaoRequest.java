package com.example.petup.dtos.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DanhGiaBaoCaoRequest {

    @NotNull(message = "Số sao không được để trống")
    @Min(1)
    @Max(5)
    private Integer soSao;

    private String nhanXet;
}
