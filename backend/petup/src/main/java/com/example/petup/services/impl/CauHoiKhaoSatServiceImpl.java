package com.example.petup.services.impl;

import com.example.petup.dtos.request.CauHoiKhaoSatRequest;
import com.example.petup.dtos.response.CauHoiKhaoSatResponse;
import com.example.petup.entities.CauHoiKhaoSat;
import com.example.petup.entities.CauTraLoiKhaoSat;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.CauHoiKhaoSatRepository;
import com.example.petup.repositories.CauTraLoiKhaoSatRepository;
import com.example.petup.services.CauHoiKhaoSatService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CauHoiKhaoSatServiceImpl implements CauHoiKhaoSatService {

    private final CauHoiKhaoSatRepository repository;
    private final CauTraLoiKhaoSatRepository cauTraLoiRepository;

    @Override
    @Transactional(readOnly = true)
    public List<CauHoiKhaoSatResponse> getAllActive() {
        return repository.findByTrangThaiOrderByThuTuAsc(true).stream()
                .filter(q -> q.getNgayXoa() == null)
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CauHoiKhaoSatResponse> getAll() {
        return repository.findByNgayXoaIsNullOrderByThuTuAsc().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CauHoiKhaoSatResponse> filter(String keyword, String loaiCauHoi, Boolean trangThai, Pageable pageable) {
        Specification<CauHoiKhaoSat> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.isNull(root.get("ngayXoa")));

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null, root.get("noiDung"));

            if (loaiCauHoi != null && !loaiCauHoi.isBlank()) {
                String trimmedType = loaiCauHoi.trim().toUpperCase(Locale.ROOT);
                predicates.add(builder.or(
                        builder.equal(builder.upper(root.get("loaiCauHoi")), trimmedType),
                        builder.like(builder.upper(root.get("loaiCauHoi")), trimmedType + "::%")));
            }
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return repository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctLoaiCauHoi() {
        Set<String> types = new LinkedHashSet<>();
        repository.findByNgayXoaIsNullOrderByThuTuAsc().forEach(q -> types.add(extractBaseType(q.getLoaiCauHoi())));
        types.addAll(List.of("TEXT", "TEXTAREA", "SINGLE_CHOICE", "MULTIPLE_CHOICE", "YES_NO"));
        return new ArrayList<>(types);
    }

    @Override
    @Transactional(readOnly = true)
    public CauHoiKhaoSatResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public CauHoiKhaoSatResponse create(CauHoiKhaoSatRequest request) {
        if (request.getNoiDung() == null || request.getNoiDung().trim().isEmpty()) {
            throw new BadRequestException("Nội dung câu hỏi không được để trống");
        }

        String baseType = normalizeBaseType(request.getLoaiCauHoi());
        String encodedType = encodeTypeWithOptions(baseType, request.getPhuongAnTraLoi());

        Integer thuTu = request.getThuTu();
        if (thuTu == null || thuTu <= 0) {
            int maxOrder = repository.findByNgayXoaIsNullOrderByThuTuAsc().stream()
                    .mapToInt(q -> q.getThuTu() != null ? q.getThuTu() : 0)
                    .max()
                    .orElse(0);
            thuTu = maxOrder + 1;
        }

        CauHoiKhaoSat cauHoi = CauHoiKhaoSat.builder()
                .noiDung(request.getNoiDung().trim())
                .loaiCauHoi(encodedType)
                .thuTu(thuTu)
                .batBuoc(request.getBatBuoc() != null ? request.getBatBuoc() : true)
                .batBuocMinhChung(request.getBatBuocMinhChung() != null ? request.getBatBuocMinhChung() : false)
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : true)
                .ngayTao(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();

        return toResponse(repository.save(cauHoi));
    }

    @Override
    @Transactional
    public CauHoiKhaoSatResponse update(UUID id, CauHoiKhaoSatRequest request) {
        CauHoiKhaoSat cauHoi = findById(id);

        List<CauTraLoiKhaoSat> existingAnswers = cauTraLoiRepository.findByCauHoiId(id);
        List<String> oldOptions = extractOptions(cauHoi.getLoaiCauHoi());
        List<String> usedOptions = findUsedOptions(oldOptions, existingAnswers);

        if (request.getNoiDung() != null) {
            if (request.getNoiDung().trim().isEmpty()) {
                throw new BadRequestException("Nội dung câu hỏi không được để trống");
            }
            cauHoi.setNoiDung(request.getNoiDung().trim());
        }

        String newBaseType = request.getLoaiCauHoi() != null
                ? normalizeBaseType(request.getLoaiCauHoi())
                : extractBaseType(cauHoi.getLoaiCauHoi());

        List<String> newOptions = request.getPhuongAnTraLoi() != null
                ? cleanOptions(request.getPhuongAnTraLoi())
                : oldOptions;

        if (!usedOptions.isEmpty() && isChoiceType(extractBaseType(cauHoi.getLoaiCauHoi()))) {
            if (!isChoiceType(newBaseType)) {
                throw new BadRequestException("Câu hỏi này đã có dữ liệu lựa chọn trong khảo sát cũ, không thể đổi sang loại câu hỏi văn bản!");
            }
            for (String usedOpt : usedOptions) {
                boolean stillExists = newOptions.stream().anyMatch(opt -> opt.equalsIgnoreCase(usedOpt));
                if (!stillExists) {
                    throw new BadRequestException("Không thể xóa phương án trả lời \"" + usedOpt + "\" vì đã được người dùng sử dụng trong phiếu khảo sát trước đây!");
                }
            }
        }

        cauHoi.setLoaiCauHoi(encodeTypeWithOptions(newBaseType, newOptions));

        if (request.getThuTu() != null && request.getThuTu() > 0) {
            cauHoi.setThuTu(request.getThuTu());
        }
        if (request.getBatBuoc() != null) {
            cauHoi.setBatBuoc(request.getBatBuoc());
        }
        if (request.getBatBuocMinhChung() != null) {
            cauHoi.setBatBuocMinhChung(request.getBatBuocMinhChung());
        }
        if (request.getTrangThai() != null) {
            cauHoi.setTrangThai(request.getTrangThai());
        }
        cauHoi.setNgayCapNhat(LocalDateTime.now());

        return toResponse(repository.save(cauHoi));
    }

    @Override
    @Transactional
    public CauHoiKhaoSatResponse updateTrangThai(UUID id, Boolean trangThai) {
        CauHoiKhaoSat cauHoi = findById(id);
        boolean nextState = trangThai != null ? trangThai : !Boolean.TRUE.equals(cauHoi.getTrangThai());
        cauHoi.setTrangThai(nextState);
        cauHoi.setNgayCapNhat(LocalDateTime.now());
        return toResponse(repository.save(cauHoi));
    }

    @Override
    @Transactional
    public List<CauHoiKhaoSatResponse> reorder(List<CauHoiKhaoSatRequest.ReorderItem> items) {
        if (items == null || items.isEmpty()) {
            return getAll();
        }
        for (CauHoiKhaoSatRequest.ReorderItem item : items) {
            if (item.getId() != null && item.getThuTu() != null) {
                repository.findById(item.getId()).ifPresent(q -> {
                    q.setThuTu(item.getThuTu());
                    q.setNgayCapNhat(LocalDateTime.now());
                    repository.save(q);
                });
            }
        }
        repository.flush();
        return getAll();
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        CauHoiKhaoSat cauHoi = findById(id);
        if (cauHoi.getNgayXoa() != null) {
            return;
        }
        cauHoi.setTrangThai(false);
        cauHoi.setNgayXoa(LocalDateTime.now());
        cauHoi.setNgayCapNhat(LocalDateTime.now());
        repository.save(cauHoi);
    }

    private CauHoiKhaoSat findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("CauHoiKhaoSat", "id", id));
    }

    public static String extractBaseType(String rawLoaiCauHoi) {
        if (rawLoaiCauHoi == null || rawLoaiCauHoi.trim().isEmpty()) {
            return "TEXT";
        }
        String raw = rawLoaiCauHoi.trim();
        if (raw.contains("::")) {
            return raw.substring(0, raw.indexOf("::")).trim().toUpperCase();
        }
        return raw.toUpperCase();
    }

    public static List<String> extractOptions(String rawLoaiCauHoi) {
        if (rawLoaiCauHoi == null) {
            return Collections.emptyList();
        }
        String baseType = extractBaseType(rawLoaiCauHoi);
        if ("YES_NO".equals(baseType)) {
            return List.of("Có", "Không");
        }
        if (!rawLoaiCauHoi.contains("::")) {
            return Collections.emptyList();
        }
        String optPart = rawLoaiCauHoi.substring(rawLoaiCauHoi.indexOf("::") + 2);
        return Arrays.stream(optPart.split("\\|\\|"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
    }

    private String normalizeBaseType(String loaiCauHoi) {
        if (loaiCauHoi == null || loaiCauHoi.trim().isEmpty()) {
            return "TEXT";
        }
        String base = extractBaseType(loaiCauHoi);
        switch (base) {
            case "TEXT":
            case "TEXTAREA":
            case "SINGLE_CHOICE":
            case "MULTIPLE_CHOICE":
            case "YES_NO":
                return base;
            default:
                return "TEXT";
        }
    }

    private boolean isChoiceType(String baseType) {
        return "SINGLE_CHOICE".equals(baseType) || "MULTIPLE_CHOICE".equals(baseType);
    }

    private List<String> cleanOptions(List<String> rawOptions) {
        if (rawOptions == null) return Collections.emptyList();
        Set<String> unique = new LinkedHashSet<>();
        for (String opt : rawOptions) {
            if (opt != null && !opt.trim().isEmpty()) {
                unique.add(opt.trim().replace("||", " ").replace("::", " "));
            }
        }
        return new ArrayList<>(unique);
    }

    private String encodeTypeWithOptions(String baseType, List<String> rawOptions) {
        if (isChoiceType(baseType)) {
            List<String> cleaned = cleanOptions(rawOptions);
            if (cleaned.size() < 2) {
                throw new BadRequestException("Câu hỏi dạng lựa chọn phải có ít nhất 2 phương án trả lời!");
            }
            return baseType + "::" + String.join("||", cleaned);
        }
        return baseType;
    }

    private List<String> findUsedOptions(List<String> options, List<CauTraLoiKhaoSat> answers) {
        if (options == null || options.isEmpty() || answers == null || answers.isEmpty()) {
            return Collections.emptyList();
        }
        Set<String> used = new LinkedHashSet<>();
        for (String opt : options) {
            for (CauTraLoiKhaoSat ans : answers) {
                String val = ans.getCauTraLoi();
                if (val == null || val.trim().isEmpty()) continue;
                // Check exact match or comma-separated match (for MULTIPLE_CHOICE)
                List<String> chosenParts = Arrays.stream(val.split(","))
                        .map(String::trim)
                        .collect(Collectors.toList());
                if (val.trim().equalsIgnoreCase(opt) || chosenParts.stream().anyMatch(p -> p.equalsIgnoreCase(opt))) {
                    used.add(opt);
                    break;
                }
            }
        }
        return new ArrayList<>(used);
    }

    private CauHoiKhaoSatResponse toResponse(CauHoiKhaoSat q) {
        String baseType = extractBaseType(q.getLoaiCauHoi());
        List<String> options = extractOptions(q.getLoaiCauHoi());
        List<CauTraLoiKhaoSat> answers = cauTraLoiRepository.findByCauHoiId(q.getId());
        List<String> usedOptions = findUsedOptions(options, answers);

        return CauHoiKhaoSatResponse.builder()
                .id(q.getId())
                .noiDung(q.getNoiDung())
                .loaiCauHoi(baseType)
                .thuTu(q.getThuTu())
                .batBuoc(Boolean.TRUE.equals(q.getBatBuoc()))
                .batBuocMinhChung(Boolean.TRUE.equals(q.getBatBuocMinhChung()))
                .trangThai(Boolean.TRUE.equals(q.getTrangThai()))
                .phuongAnTraLoi(options)
                .phuongAnDaSuDung(usedOptions)
                .daCoCauTraLoi(!answers.isEmpty())
                .soLuongCauTraLoi(answers.size())
                .ngayTao(q.getNgayTao())
                .ngayCapNhat(q.getNgayCapNhat())
                .build();
    }
}
