package com.example.petup.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CauHoiKhaoSatResponse {
    private UUID id;
    private String noiDung;
    private String loaiCauHoi;
    private Integer thuTu;
    private Boolean batBuoc;
    private Boolean batBuocMinhChung;
    private Boolean trangThai;
    private List<String> phuongAnTraLoi;
    private List<String> phuongAnDaSuDung;
    private Boolean daCoCauTraLoi;
    private Integer soLuongCauTraLoi;
    private LocalDateTime ngayTao;
    private LocalDateTime ngayCapNhat;
}
