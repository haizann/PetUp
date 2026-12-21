package com.example.petup.services;

import com.example.petup.dtos.request.PhieuBanGiaoRequest;
import com.example.petup.dtos.response.PhieuBanGiaoResponse;
import com.example.petup.enums.TrangThaiBanGiao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface PhieuBanGiaoService {
    PhieuBanGiaoResponse taoPhieu(UUID nguoiBanGiaoId, PhieuBanGiaoRequest request);

    PhieuBanGiaoResponse capNhatLichHen(UUID id, UUID nguoiBanGiaoId, PhieuBanGiaoRequest request);

    PhieuBanGiaoResponse xacNhanBanGiao(UUID id, UUID nguoiBanGiaoId, String duongDanAnh, String ghiChu);

    PhieuBanGiaoResponse xacNhanBanGiao(UUID id, UUID nguoiBanGiaoId, LocalDateTime ngayBanGiaoThucTe,
            String duongDanAnh, String ghiChuBanGiao);

    PhieuBanGiaoResponse xacNhanBanGiao(UUID id, UUID nguoiBanGiaoId, LocalDateTime ngayBanGiaoThucTe,
            String duongDanAnh, String anhBanGiaoSanPham, String ghiChuBanGiao);

    PhieuBanGiaoResponse xacNhanBanGiaoTheoHoSo(UUID nguoiBanGiaoId, PhieuBanGiaoRequest request);

    PhieuBanGiaoResponse huyPhieu(UUID id, UUID nguoiBanGiaoId, String lyDoHuy);

    PhieuBanGiaoResponse getById(UUID id);

    PhieuBanGiaoResponse getByHoSo(UUID hoSoId);

    List<PhieuBanGiaoResponse> getByNguoiNhan(UUID nguoiDungId);

    List<PhieuBanGiaoResponse> getAll();

    List<PhieuBanGiaoResponse> getByTrangThai(TrangThaiBanGiao trangThai);

    Page<PhieuBanGiaoResponse> filterAdmin(String keyword, TrangThaiBanGiao trangThai, Pageable pageable);

    Page<PhieuBanGiaoResponse> filterCuaToi(UUID nguoiDungId, TrangThaiBanGiao trangThai, String tab,
            Pageable pageable);
}
