package com.example.petup.services.impl;

import com.example.petup.dtos.request.LichSuTiemChungRequest;
import com.example.petup.dtos.response.LichSuTiemChungResponse;
import com.example.petup.entities.LichSuTiemChung;
import com.example.petup.entities.ThuCung;
import com.example.petup.entities.VacXin;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.LichSuTiemChungRepository;
import com.example.petup.repositories.ThuCungRepository;
import com.example.petup.repositories.VacXinRepository;
import com.example.petup.services.LichSuTiemChungService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LichSuTiemChungServiceImpl implements LichSuTiemChungService {

    private final LichSuTiemChungRepository repository;
    private final ThuCungRepository thuCungRepository;
    private final VacXinRepository vacXinRepository;

    @Override
    @Transactional
    public LichSuTiemChungResponse ghiNhanTiemChung(LichSuTiemChungRequest request) {
        ThuCung thuCung = thuCungRepository.findById(request.getThuCungId())
                .orElseThrow(() -> new ResourceNotFoundException("ThuCung", "id", request.getThuCungId()));

        VacXin vacXin = vacXinRepository.findById(request.getVacXinId())
                .orElseThrow(() -> new ResourceNotFoundException("VacXin", "id", request.getVacXinId()));

        LichSuTiemChung tiemChung = LichSuTiemChung.builder()
                .thuCung(thuCung)
                .vacXin(vacXin)
                .ngayTiem(LocalDateTime.now())
                .ghiChu(request.getGhiChu())
                .build();

        return toResponse(repository.save(tiemChung));
    }

    @Override
    public List<LichSuTiemChungResponse> getByThuCung(UUID thuCungId) {
        return repository.findByThuCungId(thuCungId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LichSuTiemChungResponse> getByVacXin(UUID vacXinId) {
        return repository.findByVacXinId(vacXinId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public LichSuTiemChungResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public void xoa(UUID id) {
        LichSuTiemChung tc = findById(id);
        repository.delete(tc);
    }

    private LichSuTiemChung findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("LichSuTiemChung", "id", id));
    }

    private LichSuTiemChungResponse toResponse(LichSuTiemChung t) {
        return LichSuTiemChungResponse.builder()
                .id(t.getId())
                .thuCungId(t.getThuCung() != null ? t.getThuCung().getId() : null)
                .tenThuCung(t.getThuCung() != null ? t.getThuCung().getTenThuCung() : null)
                .vacXinId(t.getVacXin() != null ? t.getVacXin().getId() : null)
                .tenVacXin(t.getVacXin() != null ? t.getVacXin().getTenVacXin() : null)
                .ngayTiem(t.getNgayTiem())
                .ghiChu(t.getGhiChu())
                .build();
    }
}
