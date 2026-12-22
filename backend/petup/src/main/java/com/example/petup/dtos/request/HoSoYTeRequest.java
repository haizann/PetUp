package com.example.petup.dtos.request;

import com.example.petup.enums.KetLuanKham;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
public class HoSoYTeRequest {

    @NotNull(message = "Phải chọn thú cưng")
    private UUID thuCungId;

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
