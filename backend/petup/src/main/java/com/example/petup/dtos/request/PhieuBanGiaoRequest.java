package com.example.petup.dtos.request;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
public class PhieuBanGiaoRequest {

    private UUID hoSoNhanNuoiId;

    private LocalDateTime ngayHen;
    private String ghiChuHen;

    private LocalDateTime ngayBanGiaoThucTe;
    private String ghiChuBanGiao;

    private String duongDanAnh;
    private String anhBanGiaoSanPham;
    private String ghiChu;
}
