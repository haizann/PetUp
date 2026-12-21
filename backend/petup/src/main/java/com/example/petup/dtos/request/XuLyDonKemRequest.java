package com.example.petup.dtos.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class XuLyDonKemRequest {
    /**
     * HUY_DON | NHAN_TAI_CUA_HANG | GIAO_HANG_TAN_NOI
     */
    private String hanhDong;
    private String tenNguoiNhan;
    private String soDienThoai;
    private String diaChiGiaoHang;
    private String lyDoHuy;
}
