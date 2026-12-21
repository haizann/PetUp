package com.example.petup.controllers;

import com.example.petup.dtos.request.NhaCungCapRequest;
import com.example.petup.dtos.response.NhaCungCapResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.NhaCungCapService;
import com.example.petup.utils.SpecificationUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/nha-cung-cap")
@RequiredArgsConstructor
public class NhaCungCapController {

    private final NhaCungCapService nhaCungCapService;

    @GetMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<NhaCungCapResponse>>> getAll(
            @RequestParam(required = false) Boolean trangThai) {
        return ResponseEntity.ok(ApiResponse.success(nhaCungCapService.getAll(trangThai)));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<NhaCungCapResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "tenNhaCungCap") String sortBy,
            @RequestParam(defaultValue = "ASC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "tenNhaCungCap",
                Set.of("tenNhaCungCap", "nguoiDaiDien", "trangThai"));
        Page<NhaCungCapResponse> result = nhaCungCapService.filter(keyword, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<NhaCungCapResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(nhaCungCapService.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<NhaCungCapResponse>> tao(@Valid @RequestBody NhaCungCapRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm nhà cung cấp thành công", nhaCungCapService.tao(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<NhaCungCapResponse>> capNhat(
            @PathVariable UUID id,
            @Valid @RequestBody NhaCungCapRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Cập nhật nhà cung cấp thành công",
                nhaCungCapService.capNhat(id, request)));
    }

    @PatchMapping("/{id}/trang-thai")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<NhaCungCapResponse>> doiTrangThai(
            @PathVariable UUID id,
            @RequestParam(required = false) Boolean trangThai) {
        return ResponseEntity.ok(ApiResponse.success(
                "Cập nhật trạng thái nhà cung cấp thành công",
                nhaCungCapService.doiTrangThai(id, trangThai)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> xoa(@PathVariable UUID id) {
        nhaCungCapService.xoa(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa nhà cung cấp thành công", null));
    }
}
