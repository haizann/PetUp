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
public class NhaCungCapResponse {
    private UUID id;
    private String tenNhaCungCap;
    private String nguoiDaiDien;
    private String soDienThoai;
    private String email;
    private String diaChi;
    private String ghiChu;
    private Boolean trangThai;
    private long soPhieuNhap;
}
