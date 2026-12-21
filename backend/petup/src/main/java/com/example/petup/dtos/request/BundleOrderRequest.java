package com.example.petup.dtos.request;

import com.example.petup.enums.PhuongThucThanhToan;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.util.UUID;

@Getter
@Setter
public class BundleOrderRequest {

    @NotNull(message = "Vui lòng chọn đơn đăng ký nhận nuôi đã được duyệt")
    private UUID hoSoNhanNuoiId;

    @NotNull(message = "Vui lòng chọn phương thức thanh toán")
    private PhuongThucThanhToan phuongThucThanhToan;

    private String ghiChu;

    @NotEmpty(message = "Vui lòng chọn ít nhất một sản phẩm để mua kèm")
    @Valid
    private List<BundleItemRequest> items;

    @Valid
    private NcbPaymentRequest ncbPayment; // Bắt buộc khi phuongThucThanhToan = VN_PAY (thanh toán xong mới tạo đơn)

    @Getter
    @Setter
    public static class BundleItemRequest {
        @NotNull(message = "Thiếu mã sản phẩm")
        private UUID sanPhamId;

        @NotNull(message = "Thiếu số lượng sản phẩm")
        @Min(value = 1, message = "Số lượng sản phẩm phải lớn hơn 0")
        private Integer soLuong;
    }
}
