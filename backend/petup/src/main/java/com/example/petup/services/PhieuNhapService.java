package com.example.petup.services;

import com.example.petup.dtos.request.PhieuNhapRequest;
import com.example.petup.dtos.response.PhieuNhapResponse;
import com.example.petup.enums.TrangThaiPhieuNhap;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface PhieuNhapService {
    PhieuNhapResponse tao(UUID nhanVienId, PhieuNhapRequest request);
    PhieuNhapResponse capNhat(UUID id, PhieuNhapRequest request);
    PhieuNhapResponse hoanThanh(UUID id);
    void xoa(UUID id);
    PhieuNhapResponse getById(UUID id);
    List<PhieuNhapResponse> getAll();
    List<String> getDistinctNhaCungCap();
    List<PhieuNhapResponse> getByTrangThai(TrangThaiPhieuNhap trangThai);
    Page<PhieuNhapResponse> filter(String keyword, TrangThaiPhieuNhap trangThai, LocalDate tuNgay, LocalDate denNgay, Pageable pageable);
}
