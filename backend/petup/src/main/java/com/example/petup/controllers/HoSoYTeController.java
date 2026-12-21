package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.HoSoYTeRequest;
import com.example.petup.dtos.response.HoSoYTeResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.enums.KetLuanKham;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.HoSoYTeService;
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
@RequestMapping("/api/ho-so-y-te")
@RequiredArgsConstructor
public class HoSoYTeController {

    private final HoSoYTeService hoSoYTeService;

    @PostMapping
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<HoSoYTeResponse>> tao(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody HoSoYTeRequest request) {
        HoSoYTeResponse response = hoSoYTeService.taoHoSo(
                userDetails.getNguoiDung().getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm hồ sơ y tế thành công", response));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<HoSoYTeResponse>> capNhat(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable UUID id,
            @Valid @RequestBody HoSoYTeRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật hồ sơ y tế thành công",
                hoSoYTeService.capNhat(id, userDetails.getNguoiDung().getId(), request)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<HoSoYTeResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(hoSoYTeService.getById(id)));
    }

    @GetMapping("/thu-cung/{thuCungId}")
    public ResponseEntity<ApiResponse<List<HoSoYTeResponse>>> getByThuCung(@PathVariable UUID thuCungId) {
        return ResponseEntity.ok(ApiResponse.success(hoSoYTeService.getByThuCung(thuCungId)));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<PageResponse<HoSoYTeResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) KetLuanKham ketLuan,
            @RequestParam(required = false) Boolean duDieuKien,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayKiemTra") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayKiemTra",
                java.util.Set.of("ngayKiemTra"),
                java.util.Map.of("ngayTao", "ngayKiemTra"));
        Page<HoSoYTeResponse> result = hoSoYTeService.filter(keyword, ketLuan, duDieuKien, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<List<HoSoYTeResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(hoSoYTeService.getAll()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<Void>> xoa(@PathVariable UUID id) {
        hoSoYTeService.xoa(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa hồ sơ y tế thành công", null));
    }
}
