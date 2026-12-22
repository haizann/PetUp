package com.example.petup.dtos.response;

import com.example.petup.enums.KetLuanKham;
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
public class HoSoYTeResponse {
    private UUID id;
    private UUID thuCungId;
    private String tenThuCung;
    private UUID bacSiId;
    private String tenBacSi;
    private BigDecimal canNang;
    private String tinhTrangSucKhoe;
    private String benhLy;
    private KetLuanKham ketLuan;
    private Boolean duDieuKienNhanNuoi;
    private LocalDateTime ngayKiemTra;
    private String duongDanAnh;
    private List<String> hinhAnhs;
    private String ghiChu;
}
