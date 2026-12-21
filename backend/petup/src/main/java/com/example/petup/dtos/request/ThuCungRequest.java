package com.example.petup.dtos.request;

import com.example.petup.enums.NhomTuoiThuCung;
import com.example.petup.enums.TrangThaiThuCung;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class ThuCungRequest {
    private String tenThuCung;
    private String loai;
    private String gioiTinh;
    private NhomTuoiThuCung nhomTuoi;
    private BigDecimal canNang;
    private String moTa;
    private String hinhAnh;
    private String diaChiCuuHo;
    private String nguonTiepNhan;
    private LocalDate ngayTiepNhan;
    private TrangThaiThuCung trangThai;
}
