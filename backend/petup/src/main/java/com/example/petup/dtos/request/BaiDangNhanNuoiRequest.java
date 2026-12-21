package com.example.petup.dtos.request;

import lombok.Getter;
import lombok.Setter;

import java.util.UUID;
import java.util.List;

@Getter
@Setter
public class BaiDangNhanNuoiRequest {
    private UUID thuCungId;
    private String tieuDe;
    private String noiDung;
    private Boolean trangThai = true;
    private List<String> hinhAnhs;
}
