package com.example.petup.dtos.request;

import com.example.petup.enums.TrangThaiUngHo;
import com.example.petup.utils.ValidationUtils;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class DonUngHoRequest {

    @NotBlank(message = "Họ tên không được để trống")
    private String hoTen;

    @Pattern(regexp = ValidationUtils.OPTIONAL_VN_PHONE_DTO_REGEX, message = "Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84)")
    private String soDienThoai;
    private String loaiUngHo;    // TIEN, HIEN_VAT
    private BigDecimal soTien;   // Số tiền nếu ủng hộ tiền
    private String noiDungUngHo; // Lời nhắn hoặc chi tiết hiện vật
    private String phuongThuc;   // TIEN_MAT, CHUYEN_KHOAN, NCB, MOMO, VN_PAY, TRUC_TIEP
    private String ghiChu;       // Ghi chú quản lý
    private TrangThaiUngHo trangThai; // Chỉ áp dụng khi quản lý ghi nhận trực tiếp
}
