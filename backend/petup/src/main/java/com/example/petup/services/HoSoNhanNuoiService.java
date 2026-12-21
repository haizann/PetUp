package com.example.petup.services;

import com.example.petup.dtos.request.HoSoNhanNuoiRequest;
import com.example.petup.dtos.request.PhieuBanGiaoRequest;
import com.example.petup.dtos.response.HoSoNhanNuoiResponse;
import com.example.petup.dtos.response.PhieuKhaoSatDetailResponse;
import com.example.petup.enums.TrangThaiNhanNuoi;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface HoSoNhanNuoiService {
    HoSoNhanNuoiResponse taoHoSo(UUID nguoiDungId, HoSoNhanNuoiRequest request);
    List<HoSoNhanNuoiResponse> getByNguoiDung(UUID nguoiDungId);
    List<HoSoNhanNuoiResponse> getAll();
    Page<HoSoNhanNuoiResponse> filterAdmin(String keyword, TrangThaiNhanNuoi trangThai, Pageable pageable);
    Page<HoSoNhanNuoiResponse> filterCuaToi(UUID nguoiDungId, String keyword, TrangThaiNhanNuoi trangThai, Pageable pageable);
    List<HoSoNhanNuoiResponse> getByTrangThai(TrangThaiNhanNuoi trangThai);
    List<HoSoNhanNuoiResponse> getByBaiDang(UUID baiDangId);
    HoSoNhanNuoiResponse getById(UUID id);
    PhieuKhaoSatDetailResponse getChiTietPhieuKhaoSat(UUID id);
    HoSoNhanNuoiResponse duyetHoSo(UUID id, UUID nguoiDuyetId, String lyDoHuy);
    HoSoNhanNuoiResponse henLich(UUID id, UUID nhanVienId, PhieuBanGiaoRequest request);
    HoSoNhanNuoiResponse tuChoiHoSo(UUID id, UUID nguoiDuyetId, String lyDoHuy);
    HoSoNhanNuoiResponse huyHoSo(UUID id, UUID nguoiHuyId, String lyDoHuy);
    HoSoNhanNuoiResponse huyHoSoCuaToi(UUID id, UUID nguoiDungId, String lyDoHuy);
    HoSoNhanNuoiResponse capNhatTrangThai(UUID id, TrangThaiNhanNuoi trangThai, UUID nguoiDuyetId, String lyDoHuy);
}
