package com.example.petup.dtos.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatRoomResponse {
    private UUID id;
    private UUID khachHangId;
    private String tenKhachHang;
    private String emailKhachHang;
    private String sdtKhachHang;
    private String anhDaiDienKhachHang;
    private String trangThai;
    private String tinNhanCuoi;
    private LocalDateTime thoiGianTinNhanCuoi;
    private int chuaDocNhanVien;
    private int chuaDocKhachHang;
    private LocalDateTime ngayTao;
}
