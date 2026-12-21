package com.example.petup.dtos.response;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Builder
public class LichSuTiemChungResponse {
    private UUID id;
    private UUID thuCungId;
    private String tenThuCung;
    private UUID vacXinId;
    private String tenVacXin;
    private LocalDateTime ngayTiem;
    private String ghiChu;
}
