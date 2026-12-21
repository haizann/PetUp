package com.example.petup.services;

import com.example.petup.dtos.request.CauHoiKhaoSatRequest;
import com.example.petup.dtos.response.CauHoiKhaoSatResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface CauHoiKhaoSatService {

    List<CauHoiKhaoSatResponse> getAllActive();

    List<CauHoiKhaoSatResponse> getAll();

    Page<CauHoiKhaoSatResponse> filter(String keyword, String loaiCauHoi, Boolean trangThai, Pageable pageable);

    List<String> getDistinctLoaiCauHoi();

    CauHoiKhaoSatResponse getById(UUID id);

    CauHoiKhaoSatResponse create(CauHoiKhaoSatRequest request);

    CauHoiKhaoSatResponse update(UUID id, CauHoiKhaoSatRequest request);

    CauHoiKhaoSatResponse updateTrangThai(UUID id, Boolean trangThai);

    List<CauHoiKhaoSatResponse> reorder(List<CauHoiKhaoSatRequest.ReorderItem> items);

    void delete(UUID id);
}
