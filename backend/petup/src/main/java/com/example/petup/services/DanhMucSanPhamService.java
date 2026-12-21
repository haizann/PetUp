package com.example.petup.services;

import com.example.petup.dtos.request.DanhMucSanPhamRequest;
import com.example.petup.dtos.response.DanhMucSanPhamResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface DanhMucSanPhamService {
    List<DanhMucSanPhamResponse> getAll();
    List<DanhMucSanPhamResponse> getAllActive();
    Page<DanhMucSanPhamResponse> filter(String keyword, Boolean trangThai, Pageable pageable);
    DanhMucSanPhamResponse getById(UUID id);
    DanhMucSanPhamResponse create(DanhMucSanPhamRequest request);
    DanhMucSanPhamResponse update(UUID id, DanhMucSanPhamRequest request);
    void delete(UUID id);
}
