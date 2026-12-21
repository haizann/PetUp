package com.example.petup.dtos.response;

import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.enums.TrangThaiNhanNuoi;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhieuBanGiaoResponse {
    private UUID id;

    private UUID hoSoNhanNuoiId;
    private TrangThaiNhanNuoi trangThaiHoSo;
    private UUID nguoiNhanId;
    private String tenNguoiNhan;
    private String soDienThoaiNguoiNhan;
    private String emailNguoiNhan;
    private String diaChiNguoiNhan;

    private UUID thuCungId;
    private String tenThuCung;
    private String loaiThuCung;
    private String gioiTinhThuCung;
    private String nhomTuoiThuCung;
    private BigDecimal canNangThuCung;
    private String hinhAnhThuCung;
    private String trangThaiThuCung;

    private LocalDateTime ngayHen;
    private String ghiChuHen;
    private LocalDateTime ngayBanGiao;
    private LocalDateTime ngayBanGiaoThucTe;
    private TrangThaiBanGiao trangThai;

    private UUID nguoiBanGiaoId;
    private String tenNguoiBanGiao;
    private UUID nguoiHuyId;
    private String tenNguoiHuy;
    private String tenNguoiDuyet;

    private String duongDanAnh;
    private String anhBanGiaoSanPham;
    private String ghiChu;
    private String ghiChuBanGiao;
    private String lyDoHuy;

    private List<DonHangResponse> donHangDiKem;
}
