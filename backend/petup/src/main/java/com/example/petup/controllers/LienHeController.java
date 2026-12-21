package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.LienHeRequest;
import com.example.petup.dtos.response.LienHeResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.enums.TrangThaiLienHe;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.LienHeService;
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
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/lien-he")
@RequiredArgsConstructor
public class LienHeController {

    private final LienHeService lienHeService;

    @PostMapping
    public ResponseEntity<ApiResponse<LienHeResponse>> guiLienHe(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody LienHeRequest request) {
        UUID nguoiDungId = (userDetails != null && userDetails.getNguoiDung() != null)
                ? userDetails.getNguoiDung().getId()
                : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đã gửi lời nhắn thành công! PetUp sẽ phản hồi sớm nhất.",
                        lienHeService.guiLienHe(nguoiDungId, request)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','QUAN_LY','NHAN_VIEN_CUU_TRO','NHAN_VIEN_CUA_HANG')")
    public ResponseEntity<ApiResponse<List<LienHeResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(lienHeService.getAll()));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAnyRole('ADMIN','QUAN_LY','NHAN_VIEN_CUU_TRO','NHAN_VIEN_CUA_HANG')")
    public ResponseEntity<ApiResponse<PageResponse<LienHeResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TrangThaiLienHe trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "ngayGui") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayGui", Set.of("ngayGui", "ngayXuLy", "hoTen"));
        Page<LienHeResponse> result = lienHeService.filter(keyword, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','QUAN_LY','NHAN_VIEN_CUU_TRO','NHAN_VIEN_CUA_HANG')")
    public ResponseEntity<ApiResponse<LienHeResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(lienHeService.getById(id)));
    }

    @PatchMapping("/{id}/xu-ly")
    @PreAuthorize("hasAnyRole('ADMIN','QUAN_LY','NHAN_VIEN_CUU_TRO','NHAN_VIEN_CUA_HANG')")
    public ResponseEntity<ApiResponse<LienHeResponse>> capNhatXuLy(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody(required = false) Map<String, String> body) {
        TrangThaiLienHe trangThai = TrangThaiLienHe.DA_XU_LY;
        String ghiChuPhanHoi = null;
        if (body != null) {
            if (body.get("trangThai") != null && !body.get("trangThai").isBlank()) {
                trangThai = TrangThaiLienHe.valueOf(body.get("trangThai").trim());
            }
            ghiChuPhanHoi = body.get("ghiChuPhanHoi");
        }
        UUID nguoiXuLyId = (userDetails != null && userDetails.getNguoiDung() != null)
                ? userDetails.getNguoiDung().getId()
                : null;
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái lời nhắn thành công",
                lienHeService.capNhatXuLy(id, trangThai, ghiChuPhanHoi, nguoiXuLyId)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','QUAN_LY')")
    public ResponseEntity<ApiResponse<Void>> xoa(@PathVariable UUID id) {
        lienHeService.xoa(id);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa lời nhắn liên hệ", null));
    }
}
