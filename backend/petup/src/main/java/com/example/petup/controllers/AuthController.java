package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.ForgotPasswordRequest;
import com.example.petup.dtos.request.GoogleLoginRequest;
import com.example.petup.dtos.request.LoginRequest;
import com.example.petup.dtos.request.LogoutRequest;
import com.example.petup.dtos.request.RegisterRequest;
import com.example.petup.dtos.request.ResetPasswordRequest;
import com.example.petup.dtos.response.AuthResponse;
import com.example.petup.dtos.response.NguoiDungResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.AuthService;
import com.example.petup.services.GoogleTokenVerifierService;
import com.example.petup.services.NguoiDungService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final NguoiDungService nguoiDungService;
    private final GoogleTokenVerifierService googleTokenVerifierService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đăng ký tài khoản thành công", response));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success("Đăng nhập thành công", response));
    }

    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> googleLogin(
            @Valid @RequestBody GoogleLoginRequest request) {
        AuthResponse response = authService.googleLogin(request);
        return ResponseEntity.ok(ApiResponse.success("Đăng nhập bằng Google thành công", response));
    }

    @GetMapping("/google-config")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getGoogleConfig() {
        return ResponseEntity.ok(ApiResponse.success(Map.of(
                "enabled", googleTokenVerifierService.isConfigured(),
                "clientId", googleTokenVerifierService.getConfiguredClientId()
        )));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(
            @RequestHeader(value = "Refresh-Token", required = false) String headerRefreshToken,
            @RequestBody(required = false) LogoutRequest body) {
        String token = (headerRefreshToken != null && !headerRefreshToken.isBlank())
                ? headerRefreshToken
                : (body != null ? body.getRefreshToken() : null);
        AuthResponse response = authService.refreshToken(token);
        return ResponseEntity.ok(ApiResponse.success("Làm mới phiên đăng nhập thành công", response));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "Refresh-Token", required = false) String headerRefreshToken,
            @RequestBody(required = false) LogoutRequest body) {
        String refreshToken = (headerRefreshToken != null && !headerRefreshToken.isBlank())
                ? headerRefreshToken
                : (body != null ? body.getRefreshToken() : null);
        authService.logout(authHeader, refreshToken);
        return ResponseEntity.ok(ApiResponse.success("Đăng xuất thành công", null));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {
        String message = authService.forgotPassword(request);
        return ResponseEntity.ok(ApiResponse.success(message, message));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.", null));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<NguoiDungResponse>> getMe(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Người dùng chưa đăng nhập"));
        }
        return ResponseEntity.ok(ApiResponse.success(nguoiDungService.getProfile(userDetails.getUsername())));
    }
}
