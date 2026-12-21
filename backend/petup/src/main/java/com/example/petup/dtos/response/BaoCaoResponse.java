package com.example.petup.dtos.response;

import com.example.petup.enums.TinhTrangSucKhoeBaoCao;
import com.example.petup.enums.TrangThaiBaoCao;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
public class BaoCaoResponse {
    private UUID id;
    private UUID hoSoNhanNuoiId;
    private Integer lanBaoCao;
    private LocalDateTime hanBaoCao;
    /**
     * Trạng thái tính động theo múi giờ Asia/Ho_Chi_Minh (CHUA_DEN_HAN | DEN_HAN |
     * DA_NOP | QUA_HAN).
     */
    private TrangThaiBaoCao trangThai;
    private UUID nguoiNhanNuoiId;
    private String tenNguoiNhanNuoi;
    private UUID thuCungId;
    private String tenThuCung;
    private String loaiThuCung;
    private String gioiTinhThuCung;
    private String nhomTuoiThuCung;
    private String hinhAnhThuCung;
    private LocalDateTime ngayBanGiaoThucTe;
    private LocalDateTime hanTheoDoi;
    /** Thời điểm người nhận nuôi nộp báo cáo (null nếu chưa nộp). */
    private LocalDateTime ngayNop;
    /**
     * Giữ alias tương thích ngược với các thành phần cũ, luôn trùng giá trị với
     * ngayNop.
     */
    private LocalDateTime ngayBaoCao;

    public LocalDateTime getNgayBaoCao() {
        return ngayBaoCao != null ? ngayBaoCao : ngayNop;
    }

    private BigDecimal canNang;
    private TinhTrangSucKhoeBaoCao tinhTrangSucKhoe;
    private LocalDate ngayThuCungMat;
    private String nguyenNhanMat;
    private String tinhTrangAnUong;
    private String tinhTrangSinhHoat;
    private String tinhTrangBenhLy;
    private String noiDungChamSoc;
    /** Ảnh đại diện đầu tiên (tương thích ngược). */
    private String hinhAnh;
    /** Danh sách toàn bộ ảnh minh chứng của báo cáo. */
    private List<String> hinhAnhs;
    private String ghiChu;
    private Boolean daXacNhan;
    private Boolean daKhoa;
    private LocalDateTime ngayXacNhan;
    private String tenNguoiXacNhan;
    private String trangThaiXuLy;
    private Boolean daDanhGia;
    private Integer soSaoDanhGia;
    private String nhanXetTrungTam;
    private String tenNguoiDanhGia;
    private LocalDateTime ngayDanhGia;
    private List<DanhGiaResponse> danhGias;

    @Getter
    @Setter
    @Builder
    public static class DanhGiaResponse {
        private UUID id;
        private UUID nguoiNhanXetId;
        private String tenNguoiNhanXet;
        private Integer soSao;
        private String nhanXet;
        private LocalDateTime ngayDanhGia;
    }
}
