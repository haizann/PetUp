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
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoSoNhanNuoiResponse {
    private UUID id;

    private UUID nguoiDungId;
    private String tenNguoiDung;
    private String soDienThoaiNguoiDung;
    private String emailNguoiDung;
    private String diaChiNguoiDung;

    private UUID baiDangId;
    private String tieuDeBaiDang;

    private UUID thuCungId;
    private String tenThuCung;
    private String loaiThuCung;
    private String gioiTinhThuCung;
    private String nhomTuoiThuCung;
    private BigDecimal canNangThuCung;
    private String hinhAnhThuCung;
    private String diaChiCuuHoThuCung;
    private String moTaThuCung;
    private String trangThaiThuCung;

    private String lyDo;
    private TrangThaiNhanNuoi trangThai;
    private LocalDateTime ngayGui;
    private LocalDateTime ngayDuyet;

    private UUID nguoiDuyetId;
    private String tenNguoiDuyet;

    private String lyDoHuy;

    // Thông tin từ PhieuBanGiao liên kết (CHO_BAN_GIAO / DA_BAN_GIAO / DA_HUY)
    private UUID phieuBanGiaoId;
    private TrangThaiBanGiao trangThaiBanGiao;
    private LocalDateTime ngayHen;
    private String ghiChuHen;
    private LocalDateTime ngayBanGiaoThucTe;
    private String ghiChuBanGiao;
    private String duongDanAnhBanGiao;
    private String tenNguoiBanGiao;
}
