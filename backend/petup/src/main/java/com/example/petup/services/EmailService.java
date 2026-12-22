package com.example.petup.services;

public interface EmailService {
    void sendPasswordResetOtp(String toEmail, String hoTen, String otpCode, int expireMinutes);
}
