package com.example.petup.dtos.response;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
public class BaiDangNhanNuoiResponse {
    private UUID id;
    private UUID thuCungId;
    private String tenThuCung;
    private String loaiThuCung;
    private String gioiTinhThuCung;
    private String nhomTuoiThuCung;
    private BigDecimal canNangThuCung;
    private String hinhAnhThuCung;
    private String trangThaiThuCung;
    private UUID nguoiDangId;
    private String tenNguoiDang;
    private String tieuDe;
    private String noiDung;
    private Boolean trangThai;
    private LocalDateTime ngayDang;
    private LocalDateTime ngayCapNhat;
    private List<String> hinhAnhs; // danh sách URL ảnh
    private String hinhAnh; // ảnh đại diện (ảnh đầu tiên)
}
