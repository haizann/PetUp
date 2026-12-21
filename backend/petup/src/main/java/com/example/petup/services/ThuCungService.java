package com.example.petup.services;

import com.example.petup.dtos.request.ThuCungRequest;
import com.example.petup.dtos.response.ThuCungResponse;
import com.example.petup.enums.NhomTuoiThuCung;
import com.example.petup.enums.TrangThaiThuCung;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ThuCungService {
    List<ThuCungResponse> getAll();
    List<ThuCungResponse> getAllByTrangThaiIn(java.util.Collection<TrangThaiThuCung> trangThais);
    List<String> getDistinctLoai();
    List<ThuCungResponse> getByTrangThai(TrangThaiThuCung trangThai);
    List<ThuCungResponse> getSanSangNhanNuoi();
    java.util.Map<String, Long> getThongKeCongKhai();
    Page<ThuCungResponse> searchNhanNuoi(String loai, String gioiTinh, NhomTuoiThuCung nhomTuoi,
            java.math.BigDecimal canNangToiThieu, java.math.BigDecimal canNangToiDa,
            String trangThaiSucKhoe, String keyword, Pageable pageable);
    Page<ThuCungResponse> filterAdmin(String keyword, String loai, String gioiTinh,
            NhomTuoiThuCung nhomTuoi, TrangThaiThuCung trangThai, String nguonTiepNhan,
            java.util.Collection<TrangThaiThuCung> phamViTrangThai, Pageable pageable);
    ThuCungResponse getById(UUID id);
    ThuCungResponse create(ThuCungRequest request);
    ThuCungResponse update(UUID id, ThuCungRequest request);
    void delete(UUID id);
}
