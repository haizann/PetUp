package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.DonUngHoRequest;
import com.example.petup.dtos.request.NcbPaymentRequest;
import com.example.petup.dtos.response.DonUngHoResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.enums.TrangThaiUngHo;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.DonUngHoService;
import com.example.petup.utils.SpecificationUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/don-ung-ho")
@RequiredArgsConstructor
public class DonUngHoController {

    private final DonUngHoService donUngHoService;

    @PostMapping
    public ResponseEntity<ApiResponse<DonUngHoResponse>> tao(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody DonUngHoRequest request) {
        UUID nguoiDungId = (userDetails != null) ? userDetails.getNguoiDung().getId() : null;
        DonUngHoResponse response = donUngHoService.taoDonUngHo(nguoiDungId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Gửi đơn ủng hộ thành công", response));
    }

    @PostMapping("/quan-ly")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<DonUngHoResponse>> taoBoiQuanLy(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody DonUngHoRequest request) {
        DonUngHoResponse response = donUngHoService.taoDonUngHoQuanLy(
                userDetails.getNguoiDung().getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm khoản quyên góp thành công", response));
    }

    @PostMapping("/{id}/thanh-toan-ncb")
    public ResponseEntity<ApiResponse<DonUngHoResponse>> thanhToanNcb(
            @PathVariable UUID id,
            @Valid @RequestBody NcbPaymentRequest request) {
        DonUngHoResponse response = donUngHoService.thanhToanNcb(id, request);
        return ResponseEntity.ok(ApiResponse.success("Thanh toán quyên góp qua Ngân hàng NCB thành công!", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<DonUngHoResponse>>> getCongKhai() {
        return ResponseEntity.ok(ApiResponse.success(donUngHoService.getCongKhai()));
    }

    @GetMapping("/cua-toi")
    public ResponseEntity<ApiResponse<List<DonUngHoResponse>>> getCuaToi(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.success(
                donUngHoService.getByNguoiDung(userDetails.getNguoiDung().getId())));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<DonUngHoResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TrangThaiUngHo trangThai,
            @RequestParam(required = false) String loaiUngHo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayUngHo") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayUngHo",
                java.util.Set.of("ngayUngHo", "soTien"));
        Page<DonUngHoResponse> result = donUngHoService.filter(keyword, trangThai, loaiUngHo, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<List<DonUngHoResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(donUngHoService.getAll()));
    }

    @GetMapping("/trang-thai/{trangThai}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<List<DonUngHoResponse>>> getByTrangThai(
            @PathVariable TrangThaiUngHo trangThai) {
        return ResponseEntity.ok(ApiResponse.success(donUngHoService.getByTrangThai(trangThai)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DonUngHoResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(donUngHoService.getById(id)));
    }

    @PatchMapping("/{id}/xac-nhan")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<DonUngHoResponse>> xacNhan(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String ghiChu) {
        return ResponseEntity.ok(ApiResponse.success("Xác nhận ủng hộ thành công",
                donUngHoService.xacNhan(id, userDetails.getNguoiDung().getId(), ghiChu)));
    }

    @PatchMapping("/{id}/huy")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<DonUngHoResponse>> huy(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String ghiChu) {
        return ResponseEntity.ok(ApiResponse.success("Hủy đơn ủng hộ thành công",
                donUngHoService.huy(id, userDetails.getNguoiDung().getId(), ghiChu)));
    }
}
