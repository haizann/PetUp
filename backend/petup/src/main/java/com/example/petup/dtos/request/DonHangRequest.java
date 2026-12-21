package com.example.petup.dtos.request;

import com.example.petup.enums.PhuongThucNhan;
import com.example.petup.enums.PhuongThucThanhToan;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.util.UUID;

@Getter
@Setter
public class DonHangRequest {

    @NotNull(message = "Vui lòng chọn phương thức thanh toán")
    private PhuongThucThanhToan phuongThucThanhToan;

    @NotNull(message = "Vui lòng chọn phương thức nhận hàng")
    private PhuongThucNhan phuongThucNhan;

    private UUID hoSoNhanNuoiId; // Liên kết đơn nhận nuôi đã duyệt (nếu mua kèm nhận nuôi nhận tại trung tâm)
    private String diaChiGiaoHang;
    private String ghiChu;
    private List<UUID> chiTietGioHangIds; // null = đặt tất cả từ giỏ
    private List<DirectItemRequest> items; // Dùng cho Mua ngay trực tiếp (không lấy từ giỏ hàng)

    @Valid
    private NcbPaymentRequest ncbPayment; // Bắt buộc khi phuongThucThanhToan = VN_PAY (thanh toán xong mới tạo đơn)

    public NcbPaymentRequest getNcbPayment() {
        return ncbPayment;
    }

    public void setNcbPayment(NcbPaymentRequest ncbPayment) {
        this.ncbPayment = ncbPayment;
    }

    @Getter
    @Setter
    public static class DirectItemRequest {
        private UUID sanPhamId;
        private Integer soLuong;
    }

    public List<DirectItemRequest> getItems() {
        return items;
    }

    public void setItems(List<DirectItemRequest> items) {
        this.items = items;
    }

    public PhuongThucThanhToan getPhuongThucThanhToan() {
        return phuongThucThanhToan;
    }

    public void setPhuongThucThanhToan(PhuongThucThanhToan phuongThucThanhToan) {
        this.phuongThucThanhToan = phuongThucThanhToan;
    }

    public PhuongThucNhan getPhuongThucNhan() {
        return phuongThucNhan;
    }

    public void setPhuongThucNhan(PhuongThucNhan phuongThucNhan) {
        this.phuongThucNhan = phuongThucNhan;
    }

    public UUID getHoSoNhanNuoiId() {
        return hoSoNhanNuoiId;
    }

    public void setHoSoNhanNuoiId(UUID hoSoNhanNuoiId) {
        this.hoSoNhanNuoiId = hoSoNhanNuoiId;
    }

    public String getDiaChiGiaoHang() {
        return diaChiGiaoHang;
    }

    public void setDiaChiGiaoHang(String diaChiGiaoHang) {
        this.diaChiGiaoHang = diaChiGiaoHang;
    }

    public String getGhiChu() {
        return ghiChu;
    }

    public void setGhiChu(String ghiChu) {
        this.ghiChu = ghiChu;
    }

    public List<UUID> getChiTietGioHangIds() {
        return chiTietGioHangIds;
    }

    public void setChiTietGioHangIds(List<UUID> chiTietGioHangIds) {
        this.chiTietGioHangIds = chiTietGioHangIds;
    }
}
