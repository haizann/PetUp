package com.example.petup.controllers;

import com.example.petup.dtos.request.SanPhamRequest;
import com.example.petup.dtos.response.SanPhamResponse;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.SanPhamService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/san-pham")
@RequiredArgsConstructor
public class SanPhamController {

    private final SanPhamService sanPhamService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<SanPhamResponse>>> getDangBan() {
        return ResponseEntity.ok(ApiResponse.success(
                sanPhamService.getByTrangThai(TrangThaiSanPham.DANG_BAN)));
    }

    @GetMapping("/filter")
    public ResponseEntity<ApiResponse<com.example.petup.dtos.response.PageResponse<SanPhamResponse>>> searchPublic(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UUID danhMucId,
            @RequestParam(required = false) String thuongHieu,
            @RequestParam(required = false) BigDecimal giaToiThieu,
            @RequestParam(required = false) BigDecimal giaToiDa,
            @RequestParam(required = false) Boolean dangGiamGia,
            @RequestParam(required = false) Boolean conHang,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "ngayTao") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        java.util.Set<String> allowed = java.util.Set.of("ngayTao", "tenSanPham", "giaBan", "soLuongTon");
        String property = allowed.contains(sortBy) ? sortBy : "ngayTao";
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(direction, property));
        Page<SanPhamResponse> result = sanPhamService.searchPublic(keyword, danhMucId, thuongHieu, giaToiThieu,
                giaToiDa,
                dangGiamGia, conHang, pageable);
        return ResponseEntity.ok(ApiResponse.success(new com.example.petup.dtos.response.PageResponse<>(
                result.getContent(), result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize())));
    }

    @GetMapping("/admin/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<com.example.petup.dtos.response.PageResponse<SanPhamResponse>>> searchAdmin(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UUID danhMucId,
            @RequestParam(required = false) TrangThaiSanPham trangThai,
            @RequestParam(required = false) String tonKhoTrangThai,
            @RequestParam(required = false) Boolean sapHetHang,
            @RequestParam(required = false) Boolean dangGiamGia,
            @RequestParam(required = false) BigDecimal giaToiThieu,
            @RequestParam(required = false) BigDecimal giaToiDa,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayTao") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        java.util.Set<String> allowed = java.util.Set.of(
                "ngayTao", "tenSanPham", "giaBan", "giaVon", "soLuongTon", "phanTramGiam");
        String property = allowed.contains(sortBy) ? sortBy : "ngayTao";
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(direction, property));
        Page<SanPhamResponse> result = sanPhamService.searchAdmin(keyword, danhMucId, trangThai,
                tonKhoTrangThai, sapHetHang, dangGiamGia, giaToiThieu, giaToiDa, pageable);
        return ResponseEntity.ok(ApiResponse.success(new com.example.petup.dtos.response.PageResponse<>(
                result.getContent(), result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize())));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<SanPhamResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(sanPhamService.getAll()));
    }

    @GetMapping("/thuong-hieu")
    public ResponseEntity<ApiResponse<List<String>>> getDistinctThuongHieu() {
        return ResponseEntity.ok(ApiResponse.success(sanPhamService.getDistinctThuongHieu()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SanPhamResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(sanPhamService.getById(id)));
    }

    @GetMapping("/danh-muc/{danhMucId}")
    public ResponseEntity<ApiResponse<List<SanPhamResponse>>> getByDanhMuc(
            @PathVariable UUID danhMucId) {
        return ResponseEntity.ok(ApiResponse.success(sanPhamService.getByDanhMuc(danhMucId)));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<SanPhamResponse>>> search(
            @RequestParam String keyword) {
        return ResponseEntity.ok(ApiResponse.success(sanPhamService.search(keyword)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<SanPhamResponse>> create(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.example.petup.config.CustomUserDetails userDetails,
            @Valid @RequestBody SanPhamRequest request) {
        // Nhân viên cửa hàng không được tự ý thiết lập giá vốn hoặc tồn kho ban đầu mà
        // phải qua nghiệp vụ Nhập kho
        if (userDetails != null && userDetails.getNguoiDung() != null
                && userDetails.getNguoiDung().getVaiTro() == com.example.petup.enums.VaiTro.NHAN_VIEN_CUA_HANG) {
            request.setSoLuongTon(0);
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm sản phẩm thành công", sanPhamService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
    public ResponseEntity<ApiResponse<SanPhamResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody SanPhamRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành công", sanPhamService.update(id, request)));
    }

    @PatchMapping("/{id}/dieu-chinh-kho")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<SanPhamResponse>> dieuChinhKho(
            @PathVariable UUID id,
            @RequestParam(required = false) Integer soLuongTon,
            @RequestParam(required = false) BigDecimal giaVon) {
        return ResponseEntity.ok(ApiResponse.success("Điều chỉnh tồn kho và giá vốn thành công",
                sanPhamService.dieuChinhKho(id, soLuongTon, giaVon)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        sanPhamService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa sản phẩm thành công", null));
    }
}
