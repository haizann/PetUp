package com.example.petup.services;

import com.example.petup.dtos.request.VacXinRequest;
import com.example.petup.dtos.response.VacXinResponse;

import java.util.List;
import java.util.UUID;

public interface VacXinService {
    VacXinResponse tao(VacXinRequest request);
    VacXinResponse capNhat(UUID id, VacXinRequest request);
    VacXinResponse getById(UUID id);
    List<VacXinResponse> getAll();
    List<VacXinResponse> getAll(String loai);
    void xoa(UUID id);
}
