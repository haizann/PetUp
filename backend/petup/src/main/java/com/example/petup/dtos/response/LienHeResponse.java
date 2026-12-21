package com.example.petup.dtos.response;

import com.example.petup.enums.TrangThaiLienHe;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LienHeResponse {
    private UUID id;
    private UUID nguoiDungId;
    private String hoTen;
    private String email;
    private String soDienThoai;
    private String noiDung;
    private TrangThaiLienHe trangThai;
    private String ghiChuPhanHoi;
    private UUID nguoiXuLyId;
    private String tenNguoiXuLy;
    private LocalDateTime ngayGui;
    private LocalDateTime ngayXuLy;
}
