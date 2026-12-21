package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.ThemGioHangRequest;
import com.example.petup.dtos.response.GioHangResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.GioHangService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/gio-hang")
@RequiredArgsConstructor
public class GioHangController {

    private final GioHangService gioHangService;

    @GetMapping
    public ResponseEntity<ApiResponse<GioHangResponse>> getGioHang(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.success(
                gioHangService.getGioHang(userDetails.getNguoiDung().getId())));
    }

    @PostMapping("/them")
    public ResponseEntity<ApiResponse<GioHangResponse>> them(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody ThemGioHangRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Thêm vào giỏ hàng thành công",
                gioHangService.themVaoGioHang(userDetails.getNguoiDung().getId(), request)));
    }

    @PatchMapping("/cap-nhat/{chiTietId}")
    public ResponseEntity<ApiResponse<GioHangResponse>> capNhat(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable UUID chiTietId,
            @RequestParam int soLuong) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành công",
                gioHangService.capNhatSoLuong(userDetails.getNguoiDung().getId(), chiTietId, soLuong)));
    }

    @DeleteMapping("/xoa/{chiTietId}")
    public ResponseEntity<ApiResponse<Void>> xoa(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable UUID chiTietId) {
        gioHangService.xoaKhoiGioHang(userDetails.getNguoiDung().getId(), chiTietId);
        return ResponseEntity.ok(ApiResponse.success("Xóa sản phẩm khỏi giỏ hàng thành công", null));
    }

    @DeleteMapping("/xoa-tat-ca")
    public ResponseEntity<ApiResponse<Void>> xoaTatCa(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        gioHangService.xoaTatCa(userDetails.getNguoiDung().getId());
        return ResponseEntity.ok(ApiResponse.success("Đã xóa toàn bộ giỏ hàng", null));
    }
}
