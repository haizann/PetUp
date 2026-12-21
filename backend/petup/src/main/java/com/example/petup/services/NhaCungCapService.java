package com.example.petup.services;

import com.example.petup.dtos.request.NhaCungCapRequest;
import com.example.petup.dtos.response.NhaCungCapResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface NhaCungCapService {
    List<NhaCungCapResponse> getAll(Boolean trangThai);
    Page<NhaCungCapResponse> filter(String keyword, Boolean trangThai, Pageable pageable);
    NhaCungCapResponse getById(UUID id);
    NhaCungCapResponse tao(NhaCungCapRequest request);
    NhaCungCapResponse capNhat(UUID id, NhaCungCapRequest request);
    NhaCungCapResponse doiTrangThai(UUID id, Boolean trangThai);
    void xoa(UUID id);
}
