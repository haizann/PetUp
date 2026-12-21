package com.example.petup.services;

import com.example.petup.dtos.request.BaoCaoRequest;
import com.example.petup.dtos.request.DanhGiaBaoCaoRequest;
import com.example.petup.dtos.response.BaoCaoResponse;
import com.example.petup.entities.HoSoNhanNuoi;
import com.example.petup.enums.TrangThaiBaoCao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface BaoCaoService {
    void khoiTaoBaKyBaoCao(HoSoNhanNuoi hoSo, LocalDateTime ngayBanGiaoThucTe);
    BaoCaoResponse taoBaoCao(UUID nguoiDungId, BaoCaoRequest request);
    BaoCaoResponse getById(UUID id);
    List<BaoCaoResponse> getByHoSo(UUID hoSoId);
    List<BaoCaoResponse> getByNguoiDung(UUID nguoiDungId);
    List<BaoCaoResponse> getAll();
    Page<BaoCaoResponse> filterAdmin(String keyword, Boolean daDanhGia, TrangThaiBaoCao trangThai, Pageable pageable);
    Page<BaoCaoResponse> filterCuaToi(UUID nguoiDungId, UUID hoSoNhanNuoiId, TrangThaiBaoCao trangThai, Pageable pageable);
    BaoCaoResponse danhGiaBaoCao(UUID baoCaoId, UUID nguoiDanhGiaId, DanhGiaBaoCaoRequest request);
    BaoCaoResponse xacNhanBaoCao(UUID baoCaoId, UUID nguoiXacNhanId);
}
