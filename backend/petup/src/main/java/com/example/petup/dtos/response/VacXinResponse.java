package com.example.petup.dtos.response;

import com.example.petup.enums.LoaiDoiTuongVacXin;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@Builder
public class VacXinResponse {
    private UUID id;
    private String tenVacXin;
    private LoaiDoiTuongVacXin doiTuong;
    private String congDung;
    private String cachSuDung;
    private String luuY;
}
