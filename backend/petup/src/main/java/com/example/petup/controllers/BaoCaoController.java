package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.BaoCaoRequest;
import com.example.petup.dtos.request.DanhGiaBaoCaoRequest;
import com.example.petup.dtos.response.BaoCaoResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.enums.TrangThaiBaoCao;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.BaoCaoService;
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
@RequestMapping("/api/bao-cao")
@RequiredArgsConstructor
public class BaoCaoController {

    private final BaoCaoService baoCaoService;
    private final com.example.petup.services.HoSoNhanNuoiService hoSoService;

    @PostMapping
    public ResponseEntity<ApiResponse<BaoCaoResponse>> tao(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody BaoCaoRequest request) {
        return ResponseEntity.status(HttpStatus.OK)
                .body(ApiResponse.success("Gửi báo cáo định kỳ thành công",
                        baoCaoService.taoBaoCao(userDetails.getNguoiDung().getId(), request)));
    }

    @PutMapping("/{id}/nop")
    public ResponseEntity<ApiResponse<BaoCaoResponse>> nopBaoCaoKy(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody BaoCaoRequest request) {
        request.setBaoCaoId(id);
        return ResponseEntity.ok(ApiResponse.success("Gửi báo cáo định kỳ thành công",
                baoCaoService.taoBaoCao(userDetails.getNguoiDung().getId(), request)));
    }

    @GetMapping("/cua-toi")
    public ResponseEntity<ApiResponse<List<BaoCaoResponse>>> getCuaToi(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new com.example.petup.exceptions.BadRequestException("Vui lòng đăng nhập để xem báo cáo chăm sóc");
        }
        return ResponseEntity.ok(ApiResponse.success(
                baoCaoService.getByNguoiDung(userDetails.getNguoiDung().getId())));
    }

    @GetMapping("/cua-toi/filter")
    public ResponseEntity<ApiResponse<PageResponse<BaoCaoResponse>>> filterCuaToi(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) UUID hoSoNhanNuoiId,
            @RequestParam(required = false) TrangThaiBaoCao trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "lanBaoCao") String sortBy,
            @RequestParam(defaultValue = "ASC") String sortDirection) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new com.example.petup.exceptions.BadRequestException("Vui lòng đăng nhập để xem báo cáo chăm sóc");
        }
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "lanBaoCao",
                java.util.Set.of("ngayNop", "lanBaoCao", "hanBaoCao"),
                java.util.Map.of("ngayBaoCao", "ngayNop", "ngayTao", "ngayNop"));
        Page<BaoCaoResponse> result = baoCaoService.filterCuaToi(
                userDetails.getNguoiDung().getId(), hoSoNhanNuoiId, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<BaoCaoResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean daDanhGia,
            @RequestParam(required = false) TrangThaiBaoCao trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "hanBaoCao") String sortBy,
            @RequestParam(defaultValue = "ASC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "hanBaoCao",
                java.util.Set.of("ngayNop", "lanBaoCao", "hanBaoCao"),
                java.util.Map.of("ngayBaoCao", "ngayNop", "ngayTao", "ngayNop"));
        Page<BaoCaoResponse> result = baoCaoService.filterAdmin(keyword, daDanhGia, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BaoCaoResponse>> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        BaoCaoResponse resp = baoCaoService.getById(id);
        validateOwnerOrStaff(userDetails, resp.getNguoiNhanNuoiId());
        return ResponseEntity.ok(ApiResponse.success(resp));
    }

    @GetMapping("/ho-so/{hoSoId}")
    public ResponseEntity<ApiResponse<List<BaoCaoResponse>>> getByHoSo(
            @PathVariable UUID hoSoId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        var hoSo = hoSoService.getById(hoSoId);
        validateOwnerOrStaff(userDetails, hoSo.getNguoiDungId());
        List<BaoCaoResponse> list = baoCaoService.getByHoSo(hoSoId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/nguoi-dung/{nguoiDungId}")
    public ResponseEntity<ApiResponse<List<BaoCaoResponse>>> getByNguoiDung(
            @PathVariable UUID nguoiDungId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        validateOwnerOrStaff(userDetails, nguoiDungId);
        List<BaoCaoResponse> list = baoCaoService.getByNguoiDung(nguoiDungId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    private void validateOwnerOrStaff(CustomUserDetails userDetails, UUID ownerId) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new com.example.petup.exceptions.BadRequestException("Vui lòng đăng nhập để xem báo cáo");
        }
        String role = userDetails.getNguoiDung().getVaiTro() != null
                ? userDetails.getNguoiDung().getVaiTro().name()
                : "";
        boolean isStaffOrManager = "QUAN_LY".equals(role) || "NHAN_VIEN_CUU_TRO".equals(role);
        if (!isStaffOrManager && (ownerId == null || !ownerId.equals(userDetails.getNguoiDung().getId()))) {
            throw new com.example.petup.exceptions.BadRequestException(
                    "Bạn chỉ có quyền xem báo cáo chăm sóc thuộc tài khoản của chính mình");
        }
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<BaoCaoResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(baoCaoService.getAll()));
    }

    @PostMapping("/{id}/danh-gia")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<BaoCaoResponse>> danhGia(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody DanhGiaBaoCaoRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đánh giá và xác nhận báo cáo thành công",
                baoCaoService.danhGiaBaoCao(id, userDetails.getNguoiDung().getId(), request)));
    }

    @PutMapping("/{id}/xac-nhan")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<BaoCaoResponse>> xacNhan(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.success("Đã xác nhận báo cáo thành công",
                baoCaoService.xacNhanBaoCao(id, userDetails.getNguoiDung().getId())));
    }
}
