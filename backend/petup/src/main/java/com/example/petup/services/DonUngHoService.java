package com.example.petup.services;

import com.example.petup.dtos.request.DonUngHoRequest;
import com.example.petup.dtos.request.NcbPaymentRequest;
import com.example.petup.dtos.response.DonUngHoResponse;
import com.example.petup.enums.TrangThaiUngHo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface DonUngHoService {
    DonUngHoResponse taoDonUngHo(UUID nguoiDungId, DonUngHoRequest request);
    DonUngHoResponse taoDonUngHoQuanLy(UUID nguoiQuanLyId, DonUngHoRequest request);
    DonUngHoResponse thanhToanNcb(UUID id, NcbPaymentRequest request);
    List<DonUngHoResponse> getCongKhai();
    List<DonUngHoResponse> getByNguoiDung(UUID nguoiDungId);
    List<DonUngHoResponse> getAll();
    Page<DonUngHoResponse> filter(String keyword, TrangThaiUngHo trangThai, String loaiUngHo, Pageable pageable);
    List<DonUngHoResponse> getByTrangThai(TrangThaiUngHo trangThai);
    DonUngHoResponse getById(UUID id);
    DonUngHoResponse xacNhan(UUID id, UUID nguoiXacNhanId, String ghiChu);
    DonUngHoResponse huy(UUID id, UUID nguoiXacNhanId, String ghiChu);
}
