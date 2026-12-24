package com.example.petup.controllers;

import com.example.petup.dtos.request.ThuCungRequest;
import com.example.petup.dtos.response.ThuCungResponse;
import com.example.petup.enums.NhomTuoiThuCung;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.ThuCungService;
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
@RequestMapping("/api/thu-cung")
@RequiredArgsConstructor
public class ThuCungController {

    private final ThuCungService thuCungService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ThuCungResponse>>> getSanSangNhanNuoi() {
        return ResponseEntity.ok(ApiResponse.success(thuCungService.getSanSangNhanNuoi()));
    }

    @GetMapping("/nhan-nuoi")
    public ResponseEntity<ApiResponse<com.example.petup.dtos.response.PageResponse<ThuCungResponse>>> searchNhanNuoi(
            @RequestParam(required = false) String loai,
            @RequestParam(required = false) String gioiTinh,
            @RequestParam(required = false) NhomTuoiThuCung nhomTuoi,
            @RequestParam(required = false) BigDecimal canNangToiThieu,
            @RequestParam(required = false) BigDecimal canNangToiDa,
            @RequestParam(required = false) String trangThaiSucKhoe,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayTao") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                buildSort(sortBy, sortDirection, "ngayTao"));
        Page<ThuCungResponse> result = thuCungService.searchNhanNuoi(loai, gioiTinh, nhomTuoi,
                canNangToiThieu, canNangToiDa, trangThaiSucKhoe, keyword, pageable);
        return ResponseEntity.ok(ApiResponse.success(toPageResponse(result)));
    }

    private Sort buildSort(String sortBy, String direction, String fallback) {
        java.util.Set<String> allowed = java.util.Set.of("ngayTao", "tenThuCung", "nhomTuoi", "canNang");
        String property = allowed.contains(sortBy) ? sortBy : fallback;
        Sort.Direction sortDirection = "ASC".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(sortDirection, property);
    }

    private com.example.petup.dtos.response.PageResponse<ThuCungResponse> toPageResponse(Page<ThuCungResponse> page) {
        return new com.example.petup.dtos.response.PageResponse<>(
                page.getContent(), page.getTotalElements(), page.getTotalPages(),
                page.getNumber(), page.getSize());
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','BAC_SI_THU_Y','QUAN_LY')")
    public ResponseEntity<ApiResponse<com.example.petup.dtos.response.PageResponse<ThuCungResponse>>> filter(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.example.petup.config.CustomUserDetails userDetails,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String loai,
            @RequestParam(required = false) String gioiTinh,
            @RequestParam(required = false) NhomTuoiThuCung nhomTuoi,
            @RequestParam(required = false) TrangThaiThuCung trangThai,
            @RequestParam(required = false) String nguonTiepNhan,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayTao") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = com.example.petup.utils.SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayTao",
                java.util.Set.of("ngayTao", "tenThuCung", "ngayTiepNhan", "canNang"));
        Page<ThuCungResponse> result = thuCungService.filterAdmin(
                keyword, loai, gioiTinh, nhomTuoi, trangThai, nguonTiepNhan, phamViTheoVaiTro(userDetails), pageable);
        return ResponseEntity.ok(ApiResponse.success(
                com.example.petup.dtos.response.PageResponse.from(result)));
    }

    /** Bác sĩ thú y chỉ được nhìn thấy thú cưng thuộc phạm vi khám và điều trị. */
    private static final java.util.Set<TrangThaiThuCung> PHAM_VI_BAC_SI = java.util.EnumSet
            .of(TrangThaiThuCung.CHO_KHAM, TrangThaiThuCung.CHO_KHAM_LAI, TrangThaiThuCung.DANG_DIEU_TRI);

    /**
     * Trạng thái mà Quản lý/Nhân viên cứu trợ được tự đặt (khám lại, tạm ngưng).
     */
    private static final java.util.Set<TrangThaiThuCung> TRANG_THAI_NHAN_SU_CUU_TRO_DUOC_DAT = java.util.EnumSet
            .of(TrangThaiThuCung.CHO_KHAM_LAI, TrangThaiThuCung.TAM_NGUNG_NHAN_NUOI);

    private boolean laBacSi(com.example.petup.config.CustomUserDetails userDetails) {
        return userDetails != null && userDetails.getNguoiDung() != null
                && userDetails.getNguoiDung().getVaiTro() == com.example.petup.enums.VaiTro.BAC_SI_THU_Y;
    }

    private java.util.Collection<TrangThaiThuCung> phamViTheoVaiTro(
            com.example.petup.config.CustomUserDetails userDetails) {
        return laBacSi(userDetails) ? PHAM_VI_BAC_SI : null;
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','BAC_SI_THU_Y','QUAN_LY')")
    public ResponseEntity<ApiResponse<List<ThuCungResponse>>> getAll(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.example.petup.config.CustomUserDetails userDetails) {
        List<ThuCungResponse> data = laBacSi(userDetails)
                ? thuCungService.getAllByTrangThaiIn(PHAM_VI_BAC_SI)
                : thuCungService.getAll();
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/loai")
    public ResponseEntity<ApiResponse<List<String>>> getDistinctLoai() {
        return ResponseEntity.ok(ApiResponse.success(thuCungService.getDistinctLoai()));
    }

    @GetMapping("/thong-ke")
    public ResponseEntity<ApiResponse<java.util.Map<String, Long>>> getThongKeCongKhai() {
        return ResponseEntity.ok(ApiResponse.success(thuCungService.getThongKeCongKhai()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ThuCungResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(thuCungService.getById(id)));
    }

    @GetMapping("/trang-thai/{trangThai}")
    public ResponseEntity<ApiResponse<List<ThuCungResponse>>> getByTrangThai(
            @PathVariable TrangThaiThuCung trangThai) {
        return ResponseEntity.ok(ApiResponse.success(thuCungService.getByTrangThai(trangThai)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<ThuCungResponse>> create(@RequestBody ThuCungRequest request) {
        // Không tin trạng thái do client gửi: thú cưng mới tiếp nhận luôn chờ bác sĩ
        // khám
        if (request.getTrangThai() != null && request.getTrangThai() != TrangThaiThuCung.CHO_KHAM) {
            throw new com.example.petup.exceptions.AccessDeniedException(
                    "Chỉ bác sĩ thú y mới được quyết định trạng thái y tế của thú cưng");
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm thú cưng thành công", thuCungService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<ThuCungResponse>> update(
            @PathVariable UUID id, @RequestBody ThuCungRequest request) {
        // Quản lý / Nhân viên cứu trợ chỉ được gửi yêu cầu khám lại hoặc tạm ngưng,
        // không đổi trạng thái y tế
        if (request.getTrangThai() != null
                && request.getTrangThai() != thuCungService.getById(id).getTrangThai()) {
            TrangThaiThuCung hienTai = thuCungService.getById(id).getTrangThai();
            if (!TRANG_THAI_NHAN_SU_CUU_TRO_DUOC_DAT.contains(request.getTrangThai())) {
                throw new com.example.petup.exceptions.AccessDeniedException(
                        "Bạn không có quyền thay đổi trạng thái y tế của thú cưng. Chỉ có thể gửi yêu cầu khám lại.");
            }
            if (hienTai == TrangThaiThuCung.DA_DUOC_NHAN_NUOI || hienTai == TrangThaiThuCung.DA_MAT) {
                throw new com.example.petup.exceptions.BadRequestException(
                        "Thú cưng đã nhận nuôi hoặc đã mất, không thể thay đổi trạng thái");
            }
            if (request.getTrangThai() == TrangThaiThuCung.CHO_KHAM_LAI
                    && hienTai != TrangThaiThuCung.DANG_CHO_DANG_BAI
                    && hienTai != TrangThaiThuCung.DANG_CHO_NHAN_NUOI) {
                throw new com.example.petup.exceptions.BadRequestException(
                        "Chỉ có thể yêu cầu khám lại cho thú cưng đang ở trạng thái Chờ đăng bài hoặc Chờ nhận nuôi");
            }
        }
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành công", thuCungService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        thuCungService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa thú cưng thành công", null));
    }
}
