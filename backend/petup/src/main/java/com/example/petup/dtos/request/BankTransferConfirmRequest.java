package com.example.petup.dtos.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BankTransferConfirmRequest {

    @Size(max = 500, message = "Đường dẫn ảnh minh chứng quá dài")
    private String anhMinhChungThanhToan;

    @Size(max = 300, message = "Ghi chú thanh toán tối đa 300 ký tự")
    private String ghiChuThanhToan;
}
