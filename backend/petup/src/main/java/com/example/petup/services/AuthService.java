package com.example.petup.services;

import com.example.petup.dtos.request.ForgotPasswordRequest;
import com.example.petup.dtos.request.GoogleLoginRequest;
import com.example.petup.dtos.request.LoginRequest;
import com.example.petup.dtos.request.RegisterRequest;
import com.example.petup.dtos.request.ResetPasswordRequest;
import com.example.petup.dtos.response.AuthResponse;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    AuthResponse googleLogin(GoogleLoginRequest request);
    AuthResponse refreshToken(String refreshToken);
    void logout(String accessToken, String refreshToken);
    String forgotPassword(ForgotPasswordRequest request);
    void resetPassword(ResetPasswordRequest request);
}
