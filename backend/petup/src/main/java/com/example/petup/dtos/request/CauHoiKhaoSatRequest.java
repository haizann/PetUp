package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.util.UUID;

@Getter
@Setter
public class CauHoiKhaoSatRequest {

    @NotBlank(message = "Nội dung câu hỏi không được để trống")
    private String noiDung;

    private String loaiCauHoi; // TEXT, TEXTAREA, SINGLE_CHOICE, MULTIPLE_CHOICE, YES_NO

    private Integer thuTu;

    private Boolean batBuoc;

    private Boolean batBuocMinhChung;

    private Boolean trangThai;

    private List<String> phuongAnTraLoi;

    @Getter
    @Setter
    public static class ReorderItem {
        private UUID id;
        private Integer thuTu;
    }
}
