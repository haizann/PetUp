package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.AdminCreateUserRequest;
import com.example.petup.dtos.request.ChangePasswordRequest;
import com.example.petup.dtos.request.NguoiDungRequest;
import com.example.petup.dtos.request.UpdateProfileRequest;
import com.example.petup.dtos.response.AuthResponse;
import com.example.petup.dtos.response.NguoiDungResponse;
import com.example.petup.dtos.response.PageResponse;
import com.example.petup.enums.VaiTro;
import com.example.petup.exceptions.AccessDeniedException;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.NguoiDungService;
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
@RequestMapping("/api/nguoi-dung")
@RequiredArgsConstructor
public class NguoiDungController {

    private final NguoiDungService nguoiDungService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<NguoiDungResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(nguoiDungService.getAll()));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<NguoiDungResponse>> createByAdmin(
            @Valid @RequestBody AdminCreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo tài khoản thành công", nguoiDungService.createByAdmin(request)));
    }

    @GetMapping("/filter")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PageResponse<NguoiDungResponse>>> filter(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) VaiTro vaiTro,
            @RequestParam(required = false) List<VaiTro> vaiTros,
            @RequestParam(required = false) Boolean trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "ngayTao") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        Pageable pageable = SpecificationUtils.buildPageable(
                page, size, sortBy, sortDirection, "ngayTao",
                java.util.Set.of("ngayTao", "hoTen"));
        Page<NguoiDungResponse> result = nguoiDungService.filter(keyword, vaiTro, vaiTros, trangThai, pageable);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(result)));
    }

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<NguoiDungResponse>> getProfile(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập để xem thông tin cá nhân");
        }
        return ResponseEntity.ok(ApiResponse.success(
                nguoiDungService.getProfile(userDetails.getUsername())));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<NguoiDungResponse>> updateOwnProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập để cập nhật thông tin cá nhân");
        }
        NguoiDungResponse updated = nguoiDungService.updateOwnProfile(userDetails.getNguoiDung().getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin cá nhân thành công", updated));
    }

    @PutMapping("/profile/password")
    public ResponseEntity<ApiResponse<AuthResponse>> changeOwnPassword(
            @Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập để thực hiện thao tác này");
        }
        AuthResponse updatedSession = nguoiDungService.changeOwnPassword(userDetails.getNguoiDung().getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật mật khẩu thành công", updatedSession));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<NguoiDungResponse>> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập");
        }
        VaiTro role = userDetails.getNguoiDung().getVaiTro();
        boolean isPrivileged = role == VaiTro.ADMIN || role == VaiTro.QUAN_LY
                || role == VaiTro.NHAN_VIEN_CUU_TRO || role == VaiTro.NHAN_VIEN_CUA_HANG || role == VaiTro.BAC_SI_THU_Y;
        if (!isPrivileged && !userDetails.getNguoiDung().getId().equals(id)) {
            throw new AccessDeniedException("Bạn không có quyền xem thông tin tài khoản này");
        }
        return ResponseEntity.ok(ApiResponse.success(nguoiDungService.getById(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<NguoiDungResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody NguoiDungRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập để cập nhật thông tin");
        }
        boolean isAdmin = userDetails.getNguoiDung().getVaiTro() == VaiTro.ADMIN;
        if (!isAdmin && !userDetails.getNguoiDung().getId().equals(id)) {
            throw new AccessDeniedException("Bạn không có quyền chỉnh sửa tài khoản của người khác");
        }
        if (!isAdmin) {
            request.setVaiTro(null);
            request.setTrangThai(null);
        }
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành công",
                nguoiDungService.update(id, request)));
    }

    @PatchMapping("/{id}/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @PathVariable UUID id,
            @RequestParam(required = false) String matKhauCu,
            @RequestParam String matKhauMoi,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập để đổi mật khẩu");
        }
        if (!userDetails.getNguoiDung().getId().equals(id)) {
            throw new AccessDeniedException("Bạn chỉ có thể đổi mật khẩu của chính mình");
        }
        nguoiDungService.changePassword(id, matKhauCu, matKhauMoi);
        return ResponseEntity.ok(ApiResponse.success("Đổi mật khẩu thành công", null));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        nguoiDungService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa người dùng thành công", null));
    }
}
