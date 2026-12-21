package com.example.petup.services.impl;

import com.example.petup.dtos.request.VacXinRequest;
import com.example.petup.dtos.response.VacXinResponse;
import com.example.petup.entities.VacXin;
import com.example.petup.enums.LoaiDoiTuongVacXin;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.VacXinRepository;
import com.example.petup.services.VacXinService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VacXinServiceImpl implements VacXinService {

    private final VacXinRepository repository;

    @Override
    @Transactional
    public VacXinResponse tao(VacXinRequest request) {
        VacXin vacXin = VacXin.builder()
                .tenVacXin(request.getTenVacXin())
                .doiTuong(request.getDoiTuong() != null ? request.getDoiTuong() : LoaiDoiTuongVacXin.CA_HAI)
                .congDung(request.getCongDung())
                .cachSuDung(request.getCachSuDung())
                .luuY(request.getLuuY())
                .build();
        return toResponse(repository.save(vacXin));
    }

    @Override
    @Transactional
    public VacXinResponse capNhat(UUID id, VacXinRequest request) {
        VacXin vacXin = findById(id);
        if (request.getTenVacXin() != null) vacXin.setTenVacXin(request.getTenVacXin());
        if (request.getDoiTuong() != null) vacXin.setDoiTuong(request.getDoiTuong());
        if (request.getCongDung() != null) vacXin.setCongDung(request.getCongDung());
        if (request.getCachSuDung() != null) vacXin.setCachSuDung(request.getCachSuDung());
        if (request.getLuuY() != null) vacXin.setLuuY(request.getLuuY());
        return toResponse(repository.save(vacXin));
    }

    @Override
    public VacXinResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    public List<VacXinResponse> getAll() {
        return getAll(null);
    }

    @Override
    public List<VacXinResponse> getAll(String loai) {
        List<LoaiDoiTuongVacXin> targets = resolveTargetSpecies(loai);
        List<VacXin> list = targets == null
                ? repository.findAll()
                : repository.findByDoiTuongIn(targets);
        return list.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void xoa(UUID id) {
        VacXin vacXin = findById(id);
        repository.delete(vacXin);
    }

    private List<LoaiDoiTuongVacXin> resolveTargetSpecies(String loai) {
        if (loai == null || loai.isBlank()) {
            return null;
        }
        String normalized = Normalizer.normalize(loai.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toUpperCase(Locale.ROOT);
        if (normalized.contains("CHO") || normalized.equals("DOG")) {
            return List.of(LoaiDoiTuongVacXin.CHO, LoaiDoiTuongVacXin.CA_HAI);
        }
        if (normalized.contains("MEO") || normalized.equals("CAT")) {
            return List.of(LoaiDoiTuongVacXin.MEO, LoaiDoiTuongVacXin.CA_HAI);
        }
        if (normalized.equals("CA_HAI")) {
            return List.of(LoaiDoiTuongVacXin.CA_HAI);
        }
        return null;
    }

    private VacXin findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("VacXin", "id", id));
    }

    private VacXinResponse toResponse(VacXin v) {
        return VacXinResponse.builder()
                .id(v.getId())
                .tenVacXin(v.getTenVacXin())
                .doiTuong(v.getDoiTuong() != null ? v.getDoiTuong() : LoaiDoiTuongVacXin.CA_HAI)
                .congDung(v.getCongDung())
                .cachSuDung(v.getCachSuDung())
                .luuY(v.getLuuY())
                .build();
    }
}
