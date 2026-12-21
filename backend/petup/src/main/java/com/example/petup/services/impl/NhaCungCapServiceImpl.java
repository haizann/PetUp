package com.example.petup.services.impl;

import com.example.petup.dtos.request.NhaCungCapRequest;
import com.example.petup.dtos.response.NhaCungCapResponse;
import com.example.petup.entities.NhaCungCap;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.NhaCungCapRepository;
import com.example.petup.repositories.PhieuNhapRepository;
import com.example.petup.services.NhaCungCapService;
import com.example.petup.utils.SpecificationUtils;
import com.example.petup.utils.ValidationUtils;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NhaCungCapServiceImpl implements NhaCungCapService {

    private final NhaCungCapRepository nhaCungCapRepository;
    private final PhieuNhapRepository phieuNhapRepository;

    @Override
    @Transactional(readOnly = true)
    public List<NhaCungCapResponse> getAll(Boolean trangThai) {
        List<NhaCungCap> list = (trangThai != null)
                ? nhaCungCapRepository.findByTrangThaiOrderByTenNhaCungCapAsc(trangThai)
                : nhaCungCapRepository.findAllByOrderByTenNhaCungCapAsc();
        return list.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NhaCungCapResponse> filter(String keyword, Boolean trangThai, Pageable pageable) {
        Specification<NhaCungCap> spec = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, root.get("id"),
                    root.get("tenNhaCungCap"),
                    root.get("nguoiDaiDien"),
                    root.get("soDienThoai"),
                    root.get("email"),
                    root.get("diaChi"));
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return nhaCungCapRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public NhaCungCapResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public NhaCungCapResponse tao(NhaCungCapRequest request) {
        String ten = normalizeRequired(request.getTenNhaCungCap(), "Tên nhà cung cấp không được để trống");
        if (nhaCungCapRepository.existsByTenNhaCungCapIgnoreCase(ten)) {
            throw new BadRequestException("Nhà cung cấp \"" + ten + "\" đã tồn tại");
        }

        String phone = ValidationUtils.normalizeAndValidatePhone(request.getSoDienThoai(), false);
        String email = normalizeOptional(request.getEmail());

        NhaCungCap entity = NhaCungCap.builder()
                .tenNhaCungCap(ten)
                .nguoiDaiDien(normalizeOptional(request.getNguoiDaiDien()))
                .soDienThoai(phone)
                .email(email)
                .diaChi(normalizeOptional(request.getDiaChi()))
                .ghiChu(normalizeOptional(request.getGhiChu()))
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : Boolean.TRUE)
                .build();

        return toResponse(nhaCungCapRepository.save(entity));
    }

    @Override
    @Transactional
    public NhaCungCapResponse capNhat(UUID id, NhaCungCapRequest request) {
        NhaCungCap existing = findById(id);

        String ten = normalizeRequired(request.getTenNhaCungCap(), "Tên nhà cung cấp không được để trống");
        if (nhaCungCapRepository.existsByTenNhaCungCapIgnoreCaseAndIdNot(ten, id)) {
            throw new BadRequestException("Nhà cung cấp \"" + ten + "\" đã tồn tại");
        }

        String phone = ValidationUtils.normalizeAndValidatePhone(request.getSoDienThoai(), false);

        existing.setTenNhaCungCap(ten);
        existing.setNguoiDaiDien(normalizeOptional(request.getNguoiDaiDien()));
        existing.setSoDienThoai(phone);
        existing.setEmail(normalizeOptional(request.getEmail()));
        existing.setDiaChi(normalizeOptional(request.getDiaChi()));
        existing.setGhiChu(normalizeOptional(request.getGhiChu()));
        if (request.getTrangThai() != null) {
            existing.setTrangThai(request.getTrangThai());
        }

        return toResponse(nhaCungCapRepository.save(existing));
    }

    @Override
    @Transactional
    public NhaCungCapResponse doiTrangThai(UUID id, Boolean trangThai) {
        NhaCungCap existing = findById(id);
        boolean nextStatus = (trangThai != null) ? trangThai : !Boolean.TRUE.equals(existing.getTrangThai());
        existing.setTrangThai(nextStatus);
        return toResponse(nhaCungCapRepository.save(existing));
    }

    @Override
    @Transactional
    public void xoa(UUID id) {
        NhaCungCap existing = findById(id);
        if (phieuNhapRepository.existsByNhaCungCapId(id)) {
            throw new BadRequestException(
                    "Nhà cung cấp đã có phiếu nhập kho liên kết, không thể xóa. Vui lòng chuyển trạng thái sang ngừng hoạt động.");
        }
        nhaCungCapRepository.delete(existing);
    }

    private NhaCungCap findById(UUID id) {
        return nhaCungCapRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("NhaCungCap", "id", id));
    }

    private String normalizeRequired(String value, String errorMessage) {
        if (value == null || value.trim().isEmpty()) {
            throw new BadRequestException(errorMessage);
        }
        return value.trim();
    }

    private String normalizeOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private NhaCungCapResponse toResponse(NhaCungCap ncc) {
        long soPhieuNhap = ncc.getId() != null ? phieuNhapRepository.countByNhaCungCapId(ncc.getId()) : 0L;
        return NhaCungCapResponse.builder()
                .id(ncc.getId())
                .tenNhaCungCap(ncc.getTenNhaCungCap())
                .nguoiDaiDien(ncc.getNguoiDaiDien())
                .soDienThoai(ncc.getSoDienThoai())
                .email(ncc.getEmail())
                .diaChi(ncc.getDiaChi())
                .ghiChu(ncc.getGhiChu())
                .trangThai(Boolean.TRUE.equals(ncc.getTrangThai()))
                .soPhieuNhap(soPhieuNhap)
                .build();
    }
}
