package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.HoSoNhanNuoiRequest;
import com.example.petup.dtos.request.PhieuBanGiaoRequest;
import com.example.petup.dtos.response.HoSoNhanNuoiResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.dtos.response.PhieuKhaoSatDetailResponse;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.HoSoNhanNuoiService;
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
@RequestMapping("/api/ho-so-nhan-nuoi")
@RequiredArgsConstructor
public class HoSoNhanNuoiController {

    private final HoSoNhanNuoiService hoSoService;

    @PostMapping
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> taoHoSo(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody HoSoNhanNuoiRequest request) {
        HoSoNhanNuoiResponse response = hoSoService.taoHoSo(userDetails.getNguoiDung().getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Gửi hồ sơ nhận nuôi thành công", response));
    }

    @GetMapping("/cua-toi")
    public ResponseEntity<ApiResponse<List<HoSoNhanNuoiResponse>>> getCuaToi(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.success(
                hoSoService.getByNguoiDung(userDetails.getNguoiDung().getId())));
    }

    @GetMapping("/cua-toi/filter")
    public ResponseEntity<ApiResponse<PageResponse<HoSoNhanNuoiResponse>>> filterCuaToi(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TrangThaiNhanNuoi trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayGui") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new com.example.petup.exceptions.BadRequestException("Vui lòng đăng nhập để xem hồ sơ nhận nuôi");
        }
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayGui",
                java.util.Set.of("ngayGui", "ngayDuyet"));
        Page<HoSoNhanNuoiResponse> result = hoSoService.filterCuaToi(
                userDetails.getNguoiDung().getId(), keyword, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<HoSoNhanNuoiResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TrangThaiNhanNuoi trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayGui") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayGui",
                java.util.Set.of("ngayGui", "ngayDuyet"));
        Page<HoSoNhanNuoiResponse> result = hoSoService.filterAdmin(keyword, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        HoSoNhanNuoiResponse resp = hoSoService.getById(id);
        validateAccess(userDetails, resp.getNguoiDungId());
        return ResponseEntity.ok(ApiResponse.success(resp));
    }

    @GetMapping("/{id}/phieu-khao-sat")
    public ResponseEntity<ApiResponse<PhieuKhaoSatDetailResponse>> getChiTietPhieuKhaoSat(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        PhieuKhaoSatDetailResponse resp = hoSoService.getChiTietPhieuKhaoSat(id);
        UUID ownerId = resp.getNguoiDangKy() != null ? resp.getNguoiDangKy().getId() : null;
        validateAccess(userDetails, ownerId);
        return ResponseEntity.ok(ApiResponse.success(resp));
    }

    private void validateAccess(CustomUserDetails userDetails, UUID ownerId) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new com.example.petup.exceptions.BadRequestException("Vui lòng đăng nhập để xem thông tin");
        }
        String role = userDetails.getNguoiDung().getVaiTro() != null
                ? userDetails.getNguoiDung().getVaiTro().name()
                : "";
        boolean isStaff = "QUAN_LY".equals(role) || "NHAN_VIEN_CUU_TRO".equals(role);
        if (!isStaff && (ownerId == null || !ownerId.equals(userDetails.getNguoiDung().getId()))) {
            throw new com.example.petup.exceptions.BadRequestException(
                    "Bạn chỉ có quyền xem đơn đăng ký nhận nuôi thuộc tài khoản của chính mình");
        }
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<HoSoNhanNuoiResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(hoSoService.getAll()));
    }

    @GetMapping("/trang-thai/{trangThai}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<HoSoNhanNuoiResponse>>> getByTrangThai(
            @PathVariable TrangThaiNhanNuoi trangThai) {
        return ResponseEntity.ok(ApiResponse.success(hoSoService.getByTrangThai(trangThai)));
    }

    @GetMapping("/bai-dang/{baiDangId}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<HoSoNhanNuoiResponse>>> getByBaiDang(
            @PathVariable UUID baiDangId) {
        return ResponseEntity.ok(ApiResponse.success(hoSoService.getByBaiDang(baiDangId)));
    }

    @PatchMapping("/{id}/duyet")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> duyetHoSo(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String lyDoHuy,
            @RequestParam(required = false) String ghiChu) {
        String note = (lyDoHuy != null && !lyDoHuy.isBlank()) ? lyDoHuy : ghiChu;
        return ResponseEntity.ok(ApiResponse.success("Duyệt hồ sơ thành công",
                hoSoService.duyetHoSo(id, userDetails.getNguoiDung().getId(), note)));
    }

    @PostMapping("/{id}/hen-lich")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> henLich(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody PhieuBanGiaoRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Lưu lịch hẹn nhận nuôi thành công",
                hoSoService.henLich(id, userDetails != null ? userDetails.getNguoiDung().getId() : null, request)));
    }

    @PutMapping("/{id}/hen-lich")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> capNhatLichHen(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody PhieuBanGiaoRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật lịch hẹn nhận nuôi thành công",
                hoSoService.henLich(id, userDetails != null ? userDetails.getNguoiDung().getId() : null, request)));
    }

    @PatchMapping("/{id}/tu-choi")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> tuChoiHoSo(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String lyDoHuy,
            @RequestParam(required = false) String ghiChu) {
        String reason = (lyDoHuy != null && !lyDoHuy.isBlank()) ? lyDoHuy : ghiChu;
        return ResponseEntity.ok(ApiResponse.success("Từ chối hồ sơ thành công",
                hoSoService.tuChoiHoSo(id, userDetails.getNguoiDung().getId(), reason)));
    }

    @PatchMapping("/{id}/huy")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> huyHoSo(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String lyDoHuy,
            @RequestParam(required = false) String ghiChu,
            @RequestBody(required = false) java.util.Map<String, String> body) {
        String reason = (lyDoHuy != null && !lyDoHuy.isBlank()) ? lyDoHuy : ghiChu;
        if ((reason == null || reason.isBlank()) && body != null) {
            reason = body.getOrDefault("lyDoHuy", body.getOrDefault("ghiChu", body.get("lyDo")));
        }
        return ResponseEntity.ok(ApiResponse.success("Hủy đơn đăng ký nhận nuôi thành công",
                hoSoService.huyHoSo(id, userDetails.getNguoiDung().getId(), reason)));
    }

    @PatchMapping("/{id}/huy-cua-toi")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> huyHoSoCuaToi(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String lyDoHuy,
            @RequestParam(required = false) String ghiChu,
            @RequestBody(required = false) java.util.Map<String, String> body) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new com.example.petup.exceptions.BadRequestException("Vui lòng đăng nhập để hủy đơn nhận nuôi");
        }
        String reason = (lyDoHuy != null && !lyDoHuy.isBlank()) ? lyDoHuy : ghiChu;
        if ((reason == null || reason.isBlank()) && body != null) {
            reason = body.getOrDefault("lyDoHuy", body.getOrDefault("ghiChu", body.get("lyDo")));
        }
        return ResponseEntity.ok(ApiResponse.success("Đã hủy đơn đăng ký nhận nuôi thành công",
                hoSoService.huyHoSoCuaToi(id, userDetails.getNguoiDung().getId(), reason)));
    }

    @PatchMapping("/{id}/trang-thai")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<HoSoNhanNuoiResponse>> capNhatTrangThai(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam TrangThaiNhanNuoi trangThai,
            @RequestParam(required = false) String lyDoHuy,
            @RequestParam(required = false) String ghiChu) {
        String reason = (lyDoHuy != null && !lyDoHuy.isBlank()) ? lyDoHuy : ghiChu;
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái thành công",
                hoSoService.capNhatTrangThai(id, trangThai, userDetails.getNguoiDung().getId(), reason)));
    }
}
