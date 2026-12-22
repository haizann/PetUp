package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.PhieuNhapRequest;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.dtos.response.PhieuNhapResponse;
import com.example.petup.enums.TrangThaiPhieuNhap;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.PhieuNhapService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/phieu-nhap")
@RequiredArgsConstructor
public class PhieuNhapController {

    private final PhieuNhapService phieuNhapService;

    @PostMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PhieuNhapResponse>> tao(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody PhieuNhapRequest request) {
        PhieuNhapResponse response = phieuNhapService.tao(userDetails.getNguoiDung().getId(), request);
        String msg = response.getTrangThai() == TrangThaiPhieuNhap.BAN_NHAP
                ? "Lưu bản nháp phiếu nhập thành công"
                : "Tạo và hoàn thành phiếu nhập kho thành công";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(msg, response));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PhieuNhapResponse>> capNhat(
            @PathVariable UUID id,
            @Valid @RequestBody PhieuNhapRequest request) {
        PhieuNhapResponse response = phieuNhapService.capNhat(id, request);
        String msg = response.getTrangThai() == TrangThaiPhieuNhap.DA_HOAN_THANH
                ? "Cập nhật và hoàn thành phiếu nhập kho thành công"
                : "Cập nhật bản nháp phiếu nhập thành công";
        return ResponseEntity.ok(ApiResponse.success(msg, response));
    }

    @PatchMapping("/{id}/hoan-thanh")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PhieuNhapResponse>> hoanThanh(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success("Hoàn thành phiếu nhập và cập nhật tồn kho thành công",
                phieuNhapService.hoanThanh(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> xoa(@PathVariable UUID id) {
        phieuNhapService.xoa(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa bản nháp phiếu nhập thành công", null));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PhieuNhapResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(phieuNhapService.getById(id)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<PhieuNhapResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(phieuNhapService.getAll()));
    }

    @GetMapping("/nha-cung-cap")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<String>>> getDistinctNhaCungCap() {
        return ResponseEntity.ok(ApiResponse.success(phieuNhapService.getDistinctNhaCungCap()));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<PhieuNhapResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TrangThaiPhieuNhap trangThai,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayNhap") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        java.util.Set<String> allowed = java.util.Set.of("ngayNhap", "tongTien");
        String property = allowed.contains(sortBy) ? sortBy : "ngayNhap";
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(direction, property));
        Page<PhieuNhapResponse> result = phieuNhapService.filter(keyword, trangThai, tuNgay, denNgay, pageable);
        return ResponseEntity.ok(ApiResponse.success(new PageResponse<>(
                result.getContent(), result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize())));
    }

    @GetMapping("/trang-thai/{trangThai}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<PhieuNhapResponse>>> getByTrangThai(
            @PathVariable TrangThaiPhieuNhap trangThai) {
        return ResponseEntity.ok(ApiResponse.success(phieuNhapService.getByTrangThai(trangThai)));
    }
}
