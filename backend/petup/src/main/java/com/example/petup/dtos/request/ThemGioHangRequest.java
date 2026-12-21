package com.example.petup.dtos.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ThemGioHangRequest {
    @NotNull(message = "Sản phẩm không được để trống")
    private UUID sanPhamId;

    @NotNull
    @Min(value = 1, message = "Số lượng ít nhất là 1")
    private Integer soLuong;
}
