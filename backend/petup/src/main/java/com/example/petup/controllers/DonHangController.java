package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.BankTransferConfirmRequest;
import com.example.petup.dtos.request.BundleOrderRequest;
import com.example.petup.dtos.request.DonHangRequest;
import com.example.petup.dtos.request.NcbPaymentRequest;
import com.example.petup.dtos.request.XuLyDonKemRequest;
import com.example.petup.dtos.response.DonHangResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.enums.PhuongThucNhan;
import com.example.petup.enums.TrangThaiDonHang;
import com.example.petup.enums.TrangThaiThanhToan;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.DonHangService;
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
@RequestMapping("/api/don-hang")
@RequiredArgsConstructor
public class DonHangController {

        private final DonHangService donHangService;

        @PostMapping
        public ResponseEntity<ApiResponse<DonHangResponse>> tao(
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @Valid @RequestBody DonHangRequest request) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để đặt hàng");
                }
                DonHangResponse response = donHangService.taoTuGioHang(
                                userDetails.getNguoiDung().getId(), request);
                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(ApiResponse.success("Đặt hàng thành công", response));
        }

        @PostMapping("/mua-kem")
        public ResponseEntity<ApiResponse<DonHangResponse>> taoDonMuaKem(
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @Valid @RequestBody BundleOrderRequest request) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để tạo đơn mua sản phẩm đi kèm");
                }
                DonHangResponse response = donHangService.taoDonMuaKem(
                                userDetails.getNguoiDung().getId(), request);
                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(ApiResponse.success("Đặt đơn mua sản phẩm đi kèm thành công", response));
        }

        @GetMapping("/ho-so-nhan-nuoi/{hoSoId}")
        public ResponseEntity<ApiResponse<List<DonHangResponse>>> getByHoSoNhanNuoi(
                        @PathVariable UUID hoSoId,
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập");
                }
                boolean isStaff = isOrderStaff(userDetails);
                return ResponseEntity.ok(ApiResponse.success(
                                donHangService.getByHoSoNhanNuoi(hoSoId, userDetails.getNguoiDung().getId(), isStaff)));
        }

        @GetMapping("/cua-toi")
        public ResponseEntity<ApiResponse<List<DonHangResponse>>> getDonHangCuaToi(
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để xem đơn hàng của bạn");
                }
                return ResponseEntity.ok(ApiResponse.success(
                                donHangService.getByNguoiDung(userDetails.getNguoiDung().getId())));
        }

        @GetMapping("/cua-toi/filter")
        public ResponseEntity<ApiResponse<PageResponse<DonHangResponse>>> filterDonHangCuaToi(
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestParam(required = false) String keyword,
                        @RequestParam(required = false) TrangThaiDonHang trangThai,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "5") int size,
                        @RequestParam(defaultValue = "ngayDat") String sortBy,
                        @RequestParam(defaultValue = "DESC") String sortDirection) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để xem đơn hàng của bạn");
                }
                java.util.Set<String> allowed = java.util.Set.of("ngayDat", "tongTien");
                String property = allowed.contains(sortBy) ? sortBy : "ngayDat";
                Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC
                                : Sort.Direction.DESC;
                Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                                Sort.by(direction, property));
                Page<DonHangResponse> result = donHangService.filterCuaToi(
                                userDetails.getNguoiDung().getId(), keyword, trangThai, pageable);
                return ResponseEntity.ok(ApiResponse.success(new PageResponse<>(
                                result.getContent(), result.getTotalElements(), result.getTotalPages(),
                                result.getNumber(), result.getSize())));
        }

        @GetMapping("/filter")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
        public ResponseEntity<ApiResponse<PageResponse<DonHangResponse>>> filterAdmin(
                        @RequestParam(required = false) String keyword,
                        @RequestParam(required = false) TrangThaiDonHang trangThai,
                        @RequestParam(required = false) TrangThaiThanhToan trangThaiThanhToan,
                        @RequestParam(required = false) PhuongThucNhan phuongThucNhan,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "8") int size,
                        @RequestParam(defaultValue = "ngayDat") String sortBy,
                        @RequestParam(defaultValue = "DESC") String sortDirection) {
                java.util.Set<String> allowed = java.util.Set.of("ngayDat", "tongTien", "trangThai");
                String property = allowed.contains(sortBy) ? sortBy : "ngayDat";
                Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC
                                : Sort.Direction.DESC;
                Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                                Sort.by(direction, property));
                Page<DonHangResponse> result = donHangService.filterAdmin(keyword, trangThai, trangThaiThanhToan,
                                phuongThucNhan, tuNgay, denNgay, pageable);
                return ResponseEntity.ok(ApiResponse.success(new PageResponse<>(
                                result.getContent(), result.getTotalElements(), result.getTotalPages(),
                                result.getNumber(), result.getSize())));
        }

        @GetMapping("/{id}")
        public ResponseEntity<ApiResponse<DonHangResponse>> getById(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để xem chi tiết đơn hàng");
                }
                DonHangResponse resp = donHangService.getById(id);
                boolean isStaffOrManager = isOrderStaff(userDetails);
                if (!isStaffOrManager
                                && (resp.getNguoiDungId() == null
                                                || !resp.getNguoiDungId().equals(userDetails.getNguoiDung().getId()))) {
                        throw new BadRequestException("Bạn chỉ có quyền xem đơn hàng thuộc tài khoản của chính mình");
                }
                return ResponseEntity.ok(ApiResponse.success(resp));
        }

        @GetMapping("/{id}/thong-tin-chuyen-khoan")
        public ResponseEntity<ApiResponse<DonHangResponse.BankTransferInfo>> getBankTransferInfo(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để xem thông tin chuyển khoản");
                }
                return ResponseEntity.ok(ApiResponse.success(
                                donHangService.getBankTransferInfo(id, userDetails.getNguoiDung().getId(),
                                                isOrderStaff(userDetails))));
        }

        @PostMapping("/{id}/xac-nhan-chuyen-khoan")
        public ResponseEntity<ApiResponse<DonHangResponse>> xacNhanDaChuyenKhoan(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @Valid @RequestBody(required = false) BankTransferConfirmRequest request) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để xác nhận thanh toán");
                }
                DonHangResponse updated = donHangService.xacNhanDaChuyenKhoan(
                                id, userDetails.getNguoiDung().getId(), request);
                return ResponseEntity.ok(ApiResponse.success(
                                "Đã ghi nhận thông báo chuyển khoản. Cửa hàng PetUp sẽ đối soát và xác nhận sớm nhất!",
                                updated));
        }

        @PostMapping("/{id}/thanh-toan-ncb")
        public ResponseEntity<ApiResponse<DonHangResponse>> thanhToanNcbSandbox(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @Valid @RequestBody NcbPaymentRequest request) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để thanh toán đơn hàng");
                }
                DonHangResponse paidOrder = donHangService.thanhToanNcbSandbox(
                                id, userDetails.getNguoiDung().getId(), request);
                return ResponseEntity.ok(ApiResponse.success(
                                "Thanh toán qua ngân hàng NCB thành công!", paidOrder));
        }

        @GetMapping
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
        public ResponseEntity<ApiResponse<List<DonHangResponse>>> getAll() {
                return ResponseEntity.ok(ApiResponse.success(donHangService.getAll()));
        }

        @GetMapping("/trang-thai/{trangThai}")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
        public ResponseEntity<ApiResponse<List<DonHangResponse>>> getByTrangThai(
                        @PathVariable TrangThaiDonHang trangThai) {
                return ResponseEntity.ok(ApiResponse.success(donHangService.getByTrangThai(trangThai)));
        }

        @PatchMapping("/{id}/trang-thai")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
        public ResponseEntity<ApiResponse<DonHangResponse>> capNhatTrangThai(
                        @PathVariable UUID id,
                        @RequestParam TrangThaiDonHang trangThai,
                        @RequestParam(required = false) String anhMinhChungGiaoHang,
                        @RequestBody(required = false) java.util.Map<String, String> body) {
                String proofPhoto = anhMinhChungGiaoHang != null ? anhMinhChungGiaoHang
                                : (body != null ? body.get("anhMinhChungGiaoHang") : null);
                return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái thành công",
                                donHangService.capNhatTrangThai(id, trangThai, proofPhoto)));
        }

        @PatchMapping("/{id}/giao-hang")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
        public ResponseEntity<ApiResponse<DonHangResponse>> capNhatGiaoHang(
                        @PathVariable UUID id,
                        @RequestParam(required = false) TrangThaiDonHang trangThai,
                        @RequestParam(required = false) String diaChiGiaoHang,
                        @RequestParam(required = false) String ghiChu,
                        @RequestParam(required = false) String anhMinhChungGiaoHang,
                        @RequestBody(required = false) java.util.Map<String, String> body) {
                String proofPhoto = anhMinhChungGiaoHang != null ? anhMinhChungGiaoHang
                                : (body != null ? body.get("anhMinhChungGiaoHang") : null);
                return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin giao hàng thành công",
                                donHangService.capNhatGiaoHang(id, trangThai, diaChiGiaoHang, ghiChu, proofPhoto)));
        }

        @PatchMapping("/{id}/trang-thai-thanh-toan")
        @PreAuthorize("hasAnyRole('NHAN_VIEN_CUA_HANG','QUAN_LY')")
        public ResponseEntity<ApiResponse<DonHangResponse>> capNhatTrangThaiThanhToan(
                        @PathVariable UUID id, @RequestParam TrangThaiThanhToan trangThaiThanhToan) {
                return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái thanh toán thành công",
                                donHangService.capNhatTrangThaiThanhToan(id, trangThaiThanhToan)));
        }

        @PatchMapping("/{id}/xu-ly-sau-huy-nhan-nuoi")
        public ResponseEntity<ApiResponse<DonHangResponse>> xuLyDonKemSauHuyNhanNuoi(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestBody XuLyDonKemRequest request) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để xử lý đơn hàng");
                }
                DonHangResponse updated = donHangService.xuLyDonKemSauHuyNhanNuoi(
                                id, userDetails.getNguoiDung().getId(), request);
                return ResponseEntity.ok(ApiResponse.success("Đã cập nhật phương án xử lý đơn hàng thành công", updated));
        }

        @PatchMapping("/{id}/huy")
        public ResponseEntity<ApiResponse<Void>> huy(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal CustomUserDetails userDetails,
                        @RequestParam(required = false) String lyDoHuy) {
                if (userDetails == null || userDetails.getNguoiDung() == null) {
                        throw new BadRequestException("Vui lòng đăng nhập để hủy đơn hàng");
                }
                donHangService.huy(id, userDetails.getNguoiDung().getId(), lyDoHuy);
                return ResponseEntity.ok(ApiResponse.success("Hủy đơn hàng thành công", null));
        }

    private boolean isOrderStaff(CustomUserDetails userDetails) {
        String role = userDetails.getNguoiDung().getVaiTro() != null
                ? userDetails.getNguoiDung().getVaiTro().name()
                : "";
        return "QUAN_LY".equals(role) || "NHAN_VIEN_CUA_HANG".equals(role) || "NHAN_VIEN_CUU_TRO".equals(role);
    }
}
