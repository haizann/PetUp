package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.PhieuBanGiaoRequest;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.dtos.response.PhieuBanGiaoResponse;
import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.PhieuBanGiaoService;
import com.example.petup.utils.SpecificationUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/phieu-ban-giao")
@RequiredArgsConstructor
public class PhieuBanGiaoController {

        private final PhieuBanGiaoService phieuBanGiaoService;

        @PostMapping
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> taoPhieu(
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestBody PhieuBanGiaoRequest request) {
                PhieuBanGiaoResponse response = phieuBanGiaoService.taoPhieu(
                                userDetails != null ? userDetails.getNguoiDung().getId() : null, request);
                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(ApiResponse.success("Hẹn lịch bàn giao thành công", response));
        }

        @PutMapping("/{id}/hen-lich")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> capNhatLichHen(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestBody PhieuBanGiaoRequest request) {
                return ResponseEntity.ok(ApiResponse.success("Điều chỉnh lịch hẹn thành công",
                                phieuBanGiaoService.capNhatLichHen(id,
                                                userDetails != null ? userDetails.getNguoiDung().getId() : null,
                                                request)));
        }

        @PostMapping("/xac-nhan")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> xacNhanBanGiaoTheoHoSo(
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestBody PhieuBanGiaoRequest request) {
                return ResponseEntity.ok(ApiResponse.success("Xác nhận bàn giao thú cưng thực tế thành công",
                                phieuBanGiaoService.xacNhanBanGiaoTheoHoSo(
                                                userDetails != null ? userDetails.getNguoiDung().getId() : null,
                                                request)));
        }

        @GetMapping("/cua-toi")
        public ResponseEntity<ApiResponse<List<PhieuBanGiaoResponse>>> getCuaToi(
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new com.example.petup.exceptions.BadRequestException(
                                        "Vui lòng đăng nhập để xem lịch hẹn và bàn giao");
                }
                return ResponseEntity.ok(ApiResponse.success(
                                phieuBanGiaoService.getByNguoiNhan(userDetails.getNguoiDung().getId())));
        }

        @GetMapping("/cua-toi/filter")
        public ResponseEntity<ApiResponse<PageResponse<PhieuBanGiaoResponse>>> filterCuaToi(
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestParam(required = false) TrangThaiBanGiao trangThai,
                        @RequestParam(required = false, defaultValue = "ALL") String tab,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "8") int size,
                        @RequestParam(defaultValue = "ngayHen") String sortBy,
                        @RequestParam(defaultValue = "DESC") String sortDirection) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new com.example.petup.exceptions.BadRequestException(
                                        "Vui lòng đăng nhập để xem lịch hẹn và bàn giao");
                }
                Pageable pageable = SpecificationUtils.buildPageable(
                                page, size, sortBy, sortDirection, "ngayHen",
                                java.util.Set.of("ngayHen", "ngayBanGiao"),
                                java.util.Map.of("ngayBanGiaoThucTe", "ngayBanGiao", "ngayTao", "ngayHen"));
                Page<PhieuBanGiaoResponse> result = phieuBanGiaoService.filterCuaToi(
                                userDetails.getNguoiDung().getId(), trangThai, tab, pageable);
                return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
        }

        @GetMapping("/filter")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<PageResponse<PhieuBanGiaoResponse>>> filter(
                        @RequestParam(required = false) String keyword,
                        @RequestParam(required = false) TrangThaiBanGiao trangThai,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "8") int size,
                        @RequestParam(defaultValue = "ngayHen") String sortBy,
                        @RequestParam(defaultValue = "DESC") String sortDirection) {
                Pageable pageable = SpecificationUtils.buildPageable(
                                page, size, sortBy, sortDirection, "ngayHen",
                                java.util.Set.of("ngayHen", "ngayBanGiao"),
                                java.util.Map.of("ngayBanGiaoThucTe", "ngayBanGiao", "ngayTao", "ngayHen"));
                Page<PhieuBanGiaoResponse> result = phieuBanGiaoService.filterAdmin(keyword, trangThai, pageable);
                return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
        }

        @GetMapping("/{id}")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> getById(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                PhieuBanGiaoResponse resp = phieuBanGiaoService.getById(id);
                validateOwnerOrStaff(userDetails, resp.getNguoiNhanId());
                return ResponseEntity.ok(ApiResponse.success(resp));
        }

        @GetMapping("/ho-so/{hoSoId}")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> getByHoSo(
                        @PathVariable UUID hoSoId,
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                PhieuBanGiaoResponse resp = phieuBanGiaoService.getByHoSo(hoSoId);
                validateOwnerOrStaff(userDetails, resp.getNguoiNhanId());
                return ResponseEntity.ok(ApiResponse.success(resp));
        }

        private void validateOwnerOrStaff(CustomUserDetails userDetails, UUID ownerId) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new com.example.petup.exceptions.BadRequestException(
                                        "Vui lòng đăng nhập để xem thông tin");
                }
                String role = userDetails.getNguoiDung().getVaiTro() != null
                                ? userDetails.getNguoiDung().getVaiTro().name()
                                : "";
                boolean isStaffOrManager = "QUAN_LY".equals(role) || "NHAN_VIEN_CUU_TRO".equals(role);
                if (!isStaffOrManager && (ownerId == null || !ownerId.equals(userDetails.getNguoiDung().getId()))) {
                        throw new com.example.petup.exceptions.BadRequestException(
                                        "Bạn chỉ có quyền xem lịch hẹn và phiếu bàn giao thuộc tài khoản của chính mình");
                }
        }

        @GetMapping
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<List<PhieuBanGiaoResponse>>> getAll() {
                return ResponseEntity.ok(ApiResponse.success(phieuBanGiaoService.getAll()));
        }

        @GetMapping("/trang-thai/{trangThai}")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<List<PhieuBanGiaoResponse>>> getByTrangThai(
                        @PathVariable TrangThaiBanGiao trangThai) {
                return ResponseEntity.ok(ApiResponse.success(phieuBanGiaoService.getByTrangThai(trangThai)));
        }

        @PatchMapping("/{id}/xac-nhan")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> xacNhanBanGiao(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime ngayBanGiaoThucTe,
                        @RequestParam(required = false) String duongDanAnh,
                        @RequestParam(required = false) String anhBanGiaoSanPham,
                        @RequestParam(required = false) String ghiChu,
                        @RequestBody(required = false) PhieuBanGiaoRequest bodyRequest) {
                LocalDateTime actualDate = ngayBanGiaoThucTe != null ? ngayBanGiaoThucTe
                                : (bodyRequest != null ? bodyRequest.getNgayBanGiaoThucTe() : null);
                String actualPhoto = duongDanAnh != null ? duongDanAnh
                                : (bodyRequest != null ? bodyRequest.getDuongDanAnh() : null);
                String actualProductPhoto = anhBanGiaoSanPham != null ? anhBanGiaoSanPham
                                : (bodyRequest != null ? bodyRequest.getAnhBanGiaoSanPham() : null);
                String actualNote = ghiChu != null ? ghiChu
                                : (bodyRequest != null
                                                ? (bodyRequest.getGhiChuBanGiao() != null
                                                                ? bodyRequest.getGhiChuBanGiao()
                                                                : bodyRequest.getGhiChu())
                                                : null);
                return ResponseEntity.ok(ApiResponse.success("Xác nhận bàn giao thú cưng thành công",
                                phieuBanGiaoService.xacNhanBanGiao(
                                                id,
                                                userDetails != null ? userDetails.getNguoiDung().getId() : null,
                                                actualDate,
                                                actualPhoto,
                                                actualProductPhoto,
                                                actualNote)));
        }

        @PatchMapping("/{id}/huy")
        @PreAuthorize("hasRole('QUAN_LY')")
        public ResponseEntity<ApiResponse<PhieuBanGiaoResponse>> huyPhieu(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestParam(required = false) String lyDoHuy,
                        @RequestParam(required = false) String ghiChu,
                        @RequestBody(required = false) java.util.Map<String, String> body) {
                String reason = (lyDoHuy != null && !lyDoHuy.isBlank()) ? lyDoHuy : ghiChu;
                if ((reason == null || reason.isBlank()) && body != null) {
                        reason = body.getOrDefault("lyDoHuy", body.getOrDefault("ghiChu", body.get("lyDo")));
                }
                return ResponseEntity.ok(ApiResponse.success("Hủy phiếu bàn giao thành công",
                                phieuBanGiaoService.huyPhieu(id,
                                                userDetails != null ? userDetails.getNguoiDung().getId() : null,
                                                reason)));
        }
}
