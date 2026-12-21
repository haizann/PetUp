package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DanhMucSanPhamRequest {
    @NotBlank(message = "Tên danh mục không được để trống")
    private String tenDanhMuc;
    private String moTa;
    private Boolean trangThai = true;
}
