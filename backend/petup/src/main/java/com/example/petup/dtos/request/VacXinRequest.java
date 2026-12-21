package com.example.petup.dtos.request;

import com.example.petup.enums.LoaiDoiTuongVacXin;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VacXinRequest {

    @NotBlank(message = "Tên vắc xin không được để trống")
    private String tenVacXin;

    private LoaiDoiTuongVacXin doiTuong;
    private String congDung;
    private String cachSuDung;
    private String luuY;
}
