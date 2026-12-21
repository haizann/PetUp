package com.example.petup.services;

import com.example.petup.dtos.request.BaiDangNhanNuoiRequest;
import com.example.petup.dtos.response.BaiDangNhanNuoiResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface BaiDangNhanNuoiService {
    List<BaiDangNhanNuoiResponse> getAll();
    List<BaiDangNhanNuoiResponse> getAllActive();
    Page<BaiDangNhanNuoiResponse> filter(String keyword, Boolean trangThai, String loai, Pageable pageable);
    List<BaiDangNhanNuoiResponse> getByNguoiDang(UUID nguoiDangId);
    BaiDangNhanNuoiResponse getById(UUID id);
    BaiDangNhanNuoiResponse create(UUID nguoiDangId, BaiDangNhanNuoiRequest request);
    BaiDangNhanNuoiResponse update(UUID id, BaiDangNhanNuoiRequest request);
    void delete(UUID id);
}
