package com.example.petup.services;

import com.example.petup.dtos.request.ThemGioHangRequest;
import com.example.petup.dtos.response.GioHangResponse;

import java.util.UUID;

public interface GioHangService {
    GioHangResponse getGioHang(UUID nguoiDungId);

    GioHangResponse themVaoGioHang(UUID nguoiDungId, ThemGioHangRequest request);

    GioHangResponse capNhatSoLuong(UUID nguoiDungId, UUID chiTietId, int soLuong);

    void xoaKhoiGioHang(UUID nguoiDungId, UUID chiTietId);

    void xoaTatCa(UUID nguoiDungId);
}
