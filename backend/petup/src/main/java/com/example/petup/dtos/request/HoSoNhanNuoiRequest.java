package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class HoSoNhanNuoiRequest {

    @NotNull(message = "Phải chọn bài đăng nhận nuôi")
    private UUID baiDangId;

    private String hoTen;
    private String soDienThoai;
    private String diaChi;

    private String lyDo;

    private java.util.List<CauTraLoiRequest> khaoSats;

    @Getter
    @Setter
    public static class CauTraLoiRequest {
        private UUID cauHoiId;
        private String cauTraLoi;
        private String duongDanAnh;
    }
}
