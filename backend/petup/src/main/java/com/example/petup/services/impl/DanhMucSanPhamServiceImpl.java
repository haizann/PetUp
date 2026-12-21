package com.example.petup.services.impl;

import com.example.petup.dtos.request.DanhMucSanPhamRequest;
import com.example.petup.dtos.response.DanhMucSanPhamResponse;
import com.example.petup.entities.DanhMucSanPham;
import com.example.petup.entities.SanPham;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.DanhMucSanPhamRepository;
import com.example.petup.repositories.SanPhamRepository;
import com.example.petup.services.DanhMucSanPhamService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DanhMucSanPhamServiceImpl implements DanhMucSanPhamService {

    private final DanhMucSanPhamRepository repository;
    private final SanPhamRepository sanPhamRepository;

    @Override
    @Transactional(readOnly = true)
    public List<DanhMucSanPhamResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DanhMucSanPhamResponse> getAllActive() {
        return repository.findByTrangThai(true).stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DanhMucSanPhamResponse> filter(String keyword, Boolean trangThai, Pageable pageable) {
        Specification<DanhMucSanPham> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("tenDanhMuc")), pattern),
                        builder.like(builder.lower(root.get("moTa")), pattern)));
            }
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }

            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return repository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public DanhMucSanPhamResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public DanhMucSanPhamResponse create(DanhMucSanPhamRequest request) {
        if (request.getTenDanhMuc() == null || request.getTenDanhMuc().trim().isEmpty()) {
            throw new BadRequestException("Tên danh mục không được để trống");
        }
        DanhMucSanPham entity = DanhMucSanPham.builder()
                .tenDanhMuc(request.getTenDanhMuc().trim())
                .moTa(request.getMoTa())
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : true)
                .build();
        return toResponse(repository.save(entity));
    }

    @Override
    @Transactional
    public DanhMucSanPhamResponse update(UUID id, DanhMucSanPhamRequest request) {
        DanhMucSanPham entity = findById(id);
        if (request.getTenDanhMuc() != null) {
            if (request.getTenDanhMuc().trim().isEmpty()) {
                throw new BadRequestException("Tên danh mục không được để trống");
            }
            entity.setTenDanhMuc(request.getTenDanhMuc().trim());
        }
        if (request.getMoTa() != null) entity.setMoTa(request.getMoTa());
        if (request.getTrangThai() != null) entity.setTrangThai(request.getTrangThai());
        return toResponse(repository.save(entity));
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        DanhMucSanPham entity = findById(id);
        if (sanPhamRepository != null) {
            List<SanPham> allLinked = sanPhamRepository.findByDanhMucId(id);
            long activeCount = allLinked.stream().filter(s -> s.getNgayXoa() == null).count();
            if (activeCount > 0) {
                throw new BadRequestException(
                        "Không thể xóa danh mục \"" + entity.getTenDanhMuc() + "\" vì đang có " + activeCount
                                + " sản phẩm thuộc danh mục này. Vui lòng chuyển sản phẩm sang danh mục khác hoặc chuyển trạng thái Ngừng hoạt động!");
            }
            if (!allLinked.isEmpty()) {
                // Nếu có sản phẩm đã xóa mềm tham chiếu khóa ngoại, chuyển sang ngừng hoạt động để tránh lỗi liên kết dữ liệu
                entity.setTrangThai(false);
                repository.save(entity);
                return;
            }
        }
        repository.delete(entity);
    }

    private DanhMucSanPham findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("DanhMucSanPham", "id", id));
    }

    public DanhMucSanPhamResponse toResponse(DanhMucSanPham d) {
        long count = 0L;
        if (sanPhamRepository != null && d.getId() != null) {
            count = sanPhamRepository.findByDanhMucId(d.getId()).stream()
                    .filter(s -> s.getNgayXoa() == null)
                    .count();
        }
        return DanhMucSanPhamResponse.builder()
                .id(d.getId())
                .tenDanhMuc(d.getTenDanhMuc())
                .moTa(d.getMoTa())
                .trangThai(d.getTrangThai())
                .soLuongSanPham(count)
                .build();
    }
}
