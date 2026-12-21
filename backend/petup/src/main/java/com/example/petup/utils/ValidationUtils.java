package com.example.petup.utils;

import com.example.petup.exceptions.BadRequestException;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Tiện ích chuẩn hóa và kiểm tra định dạng Email & Số điện thoại Việt Nam dùng chung cho Backend.
 */
public final class ValidationUtils {

    public static final String EMAIL_REGEX = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
    public static final String VN_PHONE_REGEX = "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$";
    public static final String OPTIONAL_VN_PHONE_DTO_REGEX = "^($|(\\s*(\\+84|0)(3|5|7|8|9)([\\s.-]*\\d){8}\\s*))$";

    private static final Pattern EMAIL_PATTERN = Pattern.compile(EMAIL_REGEX);
    private static final Pattern VN_PHONE_PATTERN = Pattern.compile(VN_PHONE_REGEX);

    private ValidationUtils() {
    }

    public static String normalizeAndValidateEmail(String rawEmail, boolean required) {
        if (rawEmail == null || rawEmail.trim().isEmpty()) {
            if (required) {
                throw new BadRequestException("Email không được để trống");
            }
            return null;
        }
        String normalized = rawEmail.trim().toLowerCase(Locale.ROOT);
        if (normalized.length() > 254 || normalized.contains("..") || !EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new BadRequestException("Email không đúng định dạng (vd: ten@domain.com)");
        }
        return normalized;
    }

    public static String normalizeAndValidatePhone(String rawPhone, boolean required) {
        if (rawPhone == null || rawPhone.trim().isEmpty()) {
            if (required) {
                throw new BadRequestException("Số điện thoại không được để trống");
            }
            return null;
        }
        String cleaned = rawPhone.replaceAll("[\\s.-]", "");
        if (!VN_PHONE_PATTERN.matcher(cleaned).matches()) {
            throw new BadRequestException(
                    "Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84)");
        }
        return cleaned;
    }
}
