package com.example.petup.services;

import com.example.petup.dtos.request.HoSoYTeRequest;
import com.example.petup.dtos.response.HoSoYTeResponse;
import com.example.petup.enums.KetLuanKham;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface HoSoYTeService {
    HoSoYTeResponse taoHoSo(UUID bacSiId, HoSoYTeRequest request);
    HoSoYTeResponse capNhat(UUID id, UUID bacSiId, HoSoYTeRequest request);
    HoSoYTeResponse capNhat(UUID id, HoSoYTeRequest request);
    HoSoYTeResponse getById(UUID id);
    List<HoSoYTeResponse> getByThuCung(UUID thuCungId);
    List<HoSoYTeResponse> getByBacSi(UUID bacSiId);
    List<HoSoYTeResponse> getAll();
    Page<HoSoYTeResponse> filter(String keyword, KetLuanKham ketLuan, Boolean duDieuKien, Pageable pageable);
    void xoa(UUID id);
}
