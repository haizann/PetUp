package com.example.petup.dtos.request;

import com.example.petup.enums.TinhTrangSucKhoeBaoCao;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
public class BaoCaoRequest {

    @NotNull(message = "Phải chọn hồ sơ nhận nuôi")
    private UUID hoSoNhanNuoiId;

    private UUID baoCaoId;
    private Integer lanBaoCao;

    private BigDecimal canNang;
    private TinhTrangSucKhoeBaoCao tinhTrangSucKhoe;
    private LocalDate ngayThuCungMat;
    private String nguyenNhanMat;
    private String tinhTrangAnUong;
    private String tinhTrangSinhHoat;
    private String tinhTrangBenhLy;
    private String noiDungChamSoc;
    private String hinhAnh;
    private List<String> hinhAnhs;
    private String ghiChu;
}
