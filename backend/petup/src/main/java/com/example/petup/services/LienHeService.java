package com.example.petup.services;

import com.example.petup.dtos.request.LienHeRequest;
import com.example.petup.dtos.response.LienHeResponse;
import com.example.petup.enums.TrangThaiLienHe;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface LienHeService {
    LienHeResponse guiLienHe(UUID nguoiDungId, LienHeRequest request);

    List<LienHeResponse> getAll();

    Page<LienHeResponse> filter(String keyword, TrangThaiLienHe trangThai, Pageable pageable);

    LienHeResponse getById(UUID id);

    LienHeResponse capNhatXuLy(UUID id, TrangThaiLienHe trangThai, String ghiChuPhanHoi, UUID nguoiXuLyId);

    void xoa(UUID id);

    long countChuaXuLy();
}
