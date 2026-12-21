package com.example.petup.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DanhMucSanPhamResponse {
    private UUID id;
    private String tenDanhMuc;
    private String moTa;
    private Boolean trangThai;
    private Long soLuongSanPham;
}
