package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
public class LichSuTiemChungRequest {

    @NotNull(message = "Phải chọn thú cưng")
    private UUID thuCungId;

    @NotNull(message = "Phải chọn vắc xin")
    private UUID vacXinId;

    private LocalDateTime ngayTiem;
    private String ghiChu;
}
