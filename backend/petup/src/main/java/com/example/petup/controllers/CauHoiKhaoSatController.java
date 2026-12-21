package com.example.petup.controllers;

import com.example.petup.dtos.request.CauHoiKhaoSatRequest;
import com.example.petup.dtos.response.CauHoiKhaoSatResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.CauHoiKhaoSatService;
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
import java.util.UUID;

@RestController
@RequestMapping("/api/cau-hoi-khao-sat")
@RequiredArgsConstructor
public class CauHoiKhaoSatController {

    private final CauHoiKhaoSatService service;

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<List<CauHoiKhaoSatResponse>>> getActive() {
        return ResponseEntity.ok(ApiResponse.success(service.getAllActive()));
    }

    @GetMapping
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<List<CauHoiKhaoSatResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(service.getAll()));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<CauHoiKhaoSatResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String loaiCauHoi,
            @RequestParam(required = false) Boolean trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "thuTu") String sortBy,
            @RequestParam(defaultValue = "ASC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "thuTu",
                java.util.Set.of("thuTu", "ngayTao"));
        Page<CauHoiKhaoSatResponse> result = service.filter(keyword, loaiCauHoi, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/loai")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<List<String>>> getDistinctLoai() {
        return ResponseEntity.ok(ApiResponse.success(service.getDistinctLoaiCauHoi()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<CauHoiKhaoSatResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(service.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<CauHoiKhaoSatResponse>> create(
            @Valid @RequestBody CauHoiKhaoSatRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm câu hỏi khảo sát thành công", service.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<CauHoiKhaoSatResponse>> update(
            @PathVariable UUID id,
            @RequestBody CauHoiKhaoSatRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật câu hỏi thành công", service.update(id, request)));
    }

    @PatchMapping("/{id}/trang-thai")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<CauHoiKhaoSatResponse>> updateTrangThai(
            @PathVariable UUID id,
            @RequestParam(required = false) Boolean trangThai) {
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật trạng thái câu hỏi", service.updateTrangThai(id, trangThai)));
    }

    @PutMapping("/sap-xep")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<List<CauHoiKhaoSatResponse>>> reorder(
            @RequestBody List<CauHoiKhaoSatRequest.ReorderItem> items) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu thứ tự câu hỏi mới", service.reorder(items)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa câu hỏi khảo sát", null));
    }
}
