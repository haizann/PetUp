package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.BaiDangNhanNuoiRequest;
import com.example.petup.dtos.response.BaiDangNhanNuoiResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.BaiDangNhanNuoiService;
import com.example.petup.utils.SpecificationUtils;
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
@RequestMapping("/api/bai-dang")
@RequiredArgsConstructor
public class BaiDangNhanNuoiController {

    private final BaiDangNhanNuoiService baiDangService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<BaiDangNhanNuoiResponse>>> getAllActive() {
        return ResponseEntity.ok(ApiResponse.success(baiDangService.getAllActive()));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<PageResponse<BaiDangNhanNuoiResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean trangThai,
            @RequestParam(required = false) String loai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(defaultValue = "ngayDang") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayDang",
                java.util.Set.of("ngayDang", "ngayCapNhat", "tieuDe"),
                java.util.Map.of("ngayTao", "ngayDang"));
        Page<BaiDangNhanNuoiResponse> result = baiDangService.filter(keyword, trangThai, loai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY','BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<List<BaiDangNhanNuoiResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(baiDangService.getAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BaiDangNhanNuoiResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(baiDangService.getById(id)));
    }

    @GetMapping("/cua-toi")
    public ResponseEntity<ApiResponse<List<BaiDangNhanNuoiResponse>>> getCuaToi(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.success(
                baiDangService.getByNguoiDang(userDetails.getNguoiDung().getId())));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<BaiDangNhanNuoiResponse>> create(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody BaiDangNhanNuoiRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đăng bài thành công",
                        baiDangService.create(userDetails.getNguoiDung().getId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('NHAN_VIEN_CUU_TRO','QUAN_LY')")
    public ResponseEntity<ApiResponse<BaiDangNhanNuoiResponse>> update(
            @PathVariable UUID id, @RequestBody BaiDangNhanNuoiRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành công", baiDangService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        baiDangService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa bài đăng thành công", null));
    }
}
