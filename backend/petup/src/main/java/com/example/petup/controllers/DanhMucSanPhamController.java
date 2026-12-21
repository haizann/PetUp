package com.example.petup.controllers;

import com.example.petup.dtos.request.DanhMucSanPhamRequest;
import com.example.petup.dtos.response.DanhMucSanPhamResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.DanhMucSanPhamService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/danh-muc")
@RequiredArgsConstructor
public class DanhMucSanPhamController {

    private final DanhMucSanPhamService service;

    @GetMapping
    public ResponseEntity<ApiResponse<List<DanhMucSanPhamResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(service.getAllActive()));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<DanhMucSanPhamResponse>>> getAllIncludeInactive() {
        return ResponseEntity.ok(ApiResponse.success(service.getAll()));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<DanhMucSanPhamResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "tenDanhMuc") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        java.util.Set<String> allowed = java.util.Set.of("tenDanhMuc", "trangThai", "id");
        String property = allowed.contains(sortBy) ? sortBy : "tenDanhMuc";
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(direction, property));
        Page<DanhMucSanPhamResponse> result = service.filter(keyword, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(new PageResponse<>(
                result.getContent(), result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize())));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DanhMucSanPhamResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(service.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<DanhMucSanPhamResponse>> create(
            @Valid @RequestBody DanhMucSanPhamRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo danh mục thành công", service.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<DanhMucSanPhamResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody DanhMucSanPhamRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành công", service.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa danh mục thành công", null));
    }
}
