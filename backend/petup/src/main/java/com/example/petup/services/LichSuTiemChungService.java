package com.example.petup.services;

import com.example.petup.dtos.request.LichSuTiemChungRequest;
import com.example.petup.dtos.response.LichSuTiemChungResponse;

import java.util.List;
import java.util.UUID;

public interface LichSuTiemChungService {
    LichSuTiemChungResponse ghiNhanTiemChung(LichSuTiemChungRequest request);
    List<LichSuTiemChungResponse> getByThuCung(UUID thuCungId);
    List<LichSuTiemChungResponse> getByVacXin(UUID vacXinId);
    LichSuTiemChungResponse getById(UUID id);
    void xoa(UUID id);
}
