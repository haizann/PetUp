package com.example.petup.services.impl;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.ForgotPasswordRequest;
import com.example.petup.dtos.request.GoogleLoginRequest;
import com.example.petup.dtos.request.LoginRequest;
import com.example.petup.dtos.request.RegisterRequest;
import com.example.petup.dtos.request.ResetPasswordRequest;
import com.example.petup.dtos.response.AuthResponse;
import com.example.petup.entities.NguoiDung;
import com.example.petup.enums.VaiTro;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.services.AuthService;
import com.example.petup.services.EmailService;
import com.example.petup.services.GoogleTokenVerifierService;
import com.example.petup.services.TokenRevocationService;
import com.example.petup.utils.JwtUtils;
import com.example.petup.utils.ValidationUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final NguoiDungRepository nguoiDungRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsServiceImpl userDetailsService;
    private final GoogleTokenVerifierService googleTokenVerifierService;
    private final TokenRevocationService tokenRevocationService;
    private final EmailService emailService;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String tenDangNhap = request.getTenDangNhap().trim().toLowerCase(Locale.ROOT);
        String email = ValidationUtils.normalizeAndValidateEmail(request.getEmail(), true);
        String hoTen = request.getHoTen().trim();
        String matKhau = request.getMatKhau();

        if (request.getXacNhanMatKhau() != null && !matKhau.equals(request.getXacNhanMatKhau())) {
            throw new BadRequestException("Mật khẩu xác nhận không trùng khớp");
        }

        if (matKhau.trim().length() < 6) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 6 ký tự");
        }

        String normalizedPhone = normalizeAndValidatePhone(request.getSoDienThoai());
        if (request.getNgaySinh() != null && request.getNgaySinh().isAfter(LocalDate.now())) {
            throw new BadRequestException("Ngày sinh không được lớn hơn ngày hiện tại");
        }

        if (nguoiDungRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("Email đã được sử dụng: " + email);
        }
        if (nguoiDungRepository.existsByTenDangNhapIgnoreCase(tenDangNhap)) {
            throw new BadRequestException("Tên đăng nhập đã tồn tại: " + tenDangNhap);
        }

        // Đăng ký công khai LUÔN mặc định vai trò KHACH_HANG, tuyệt đối không nhận vai
        // trò từ client
        NguoiDung nguoiDung = NguoiDung.builder()
                .tenDangNhap(tenDangNhap)
                .email(email)
                .matKhau(passwordEncoder.encode(matKhau))
                .hoTen(hoTen)
                .soDienThoai(normalizedPhone)
                .diaChi(trimOrNull(request.getDiaChi()))
                .ngaySinh(request.getNgaySinh())
                .gioiTinh(trimOrNull(request.getGioiTinh()))
                .vaiTro(VaiTro.KHACH_HANG)
                .trangThai(true)
                .nhaCungCapDangNhap("LOCAL")
                .coMatKhau(true)
                .tokenVersion(0)
                .ngayTao(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();

        nguoiDung = nguoiDungRepository.save(nguoiDung);

        return issueTokensAndBuildResponse(nguoiDung);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = resolveIdentifier(request);
        if (identifier.isBlank()) {
            throw new BadRequestException("Vui lòng nhập tên đăng nhập hoặc email");
        }

        Optional<NguoiDung> optionalUser = nguoiDungRepository.findByTenDangNhapIgnoreCase(identifier)
                .or(() -> nguoiDungRepository.findByEmailIgnoreCase(identifier));

        if (optionalUser.isEmpty()) {
            throw new BadRequestException("Tên đăng nhập/email hoặc mật khẩu không chính xác");
        }

        NguoiDung nguoiDung = optionalUser.get();
        validateAccountActive(nguoiDung);

        if (!nguoiDung.hasLocalPassword()) {
            throw new BadRequestException(
                    "Tài khoản này được tạo bằng Google và chưa thiết lập mật khẩu. Vui lòng đăng nhập bằng Google hoặc thiết lập mật khẩu trong Thông tin cá nhân.");
        }

        String loginPrincipal = (nguoiDung.getTenDangNhap() != null && !nguoiDung.getTenDangNhap().isBlank())
                ? nguoiDung.getTenDangNhap()
                : nguoiDung.getEmail();

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginPrincipal, request.getMatKhau()));
            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            return issueTokensAndBuildResponse(userDetails.getNguoiDung());
        } catch (DisabledException | LockedException ex) {
            throw new BadRequestException(
                    "Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động. Vui lòng liên hệ quản trị viên.");
        } catch (BadCredentialsException ex) {
            throw new BadRequestException("Tên đăng nhập/email hoặc mật khẩu không chính xác");
        }
    }

    @Override
    @Transactional
    public AuthResponse googleLogin(GoogleLoginRequest request) {
        GoogleTokenVerifierService.GoogleUserInfo googleUser = googleTokenVerifierService
                .verifyIdToken(request.getIdToken());

        String googleId = googleUser.googleId();
        String googleEmail = googleUser.email().trim().toLowerCase(Locale.ROOT);

        // 1. Nếu Google ID đã liên kết với một tài khoản PetUp -> đăng nhập trực tiếp
        // tài khoản đó
        Optional<NguoiDung> byGoogleId = nguoiDungRepository.findByGoogleId(googleId);
        if (byGoogleId.isPresent()) {
            NguoiDung existing = byGoogleId.get();
            validateAccountActive(existing);
            // Không ghi đè mật khẩu, vai trò hoặc thông tin tài khoản hiện có
            return issueTokensAndBuildResponse(existing);
        }

        // 2. Nếu email Google đã tồn tại trong PetUp -> kiểm tra và liên kết an toàn,
        // tránh tạo trùng
        Optional<NguoiDung> byEmail = nguoiDungRepository.findByEmailIgnoreCase(googleEmail);
        if (byEmail.isPresent()) {
            NguoiDung existing = byEmail.get();
            validateAccountActive(existing);

            // Không cho phép nhiều Google account liên kết vào cùng 1 tài khoản PetUp
            if (existing.isGoogleLinked() && !googleId.equals(existing.getGoogleId())) {
                throw new BadRequestException(
                        "Tài khoản với email này đã được liên kết với một tài khoản Google khác.");
            }

            // Liên kết an toàn: chỉ cập nhật thông tin liên kết Google, KHÔNG ghi đè mật
            // khẩu, vai trò hay hồ sơ hiện có
            existing.setGoogleId(googleId);
            existing.setGoogleEmail(googleEmail);
            existing.setNhaCungCapDangNhap(existing.hasLocalPassword() ? "LOCAL_GOOGLE" : "GOOGLE");
            existing.setNgayCapNhat(LocalDateTime.now());
            existing = nguoiDungRepository.save(existing);

            return issueTokensAndBuildResponse(existing);
        }

        // 3. Nếu chưa tồn tại -> tạo tài khoản mới mặc định vai trò KHACH_HANG (Google
        // không quyết định quyền)
        String generatedUsername = generateUniqueUsernameFromEmail(googleEmail);
        String displayName = (googleUser.fullName() != null && !googleUser.fullName().isBlank())
                ? googleUser.fullName().trim()
                : generatedUsername;

        NguoiDung newUser = NguoiDung.builder()
                .tenDangNhap(generatedUsername)
                .email(googleEmail)
                .matKhau(null)
                .coMatKhau(false)
                .hoTen(displayName)
                .anhDaiDien(trimOrNull(googleUser.pictureUrl()))
                .googleId(googleId)
                .googleEmail(googleEmail)
                .nhaCungCapDangNhap("GOOGLE")
                .vaiTro(VaiTro.KHACH_HANG)
                .trangThai(true)
                .tokenVersion(0)
                .ngayTao(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();

        newUser = nguoiDungRepository.save(newUser);
        return issueTokensAndBuildResponse(newUser);
    }

    @Override
    @Transactional
    public AuthResponse refreshToken(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new BadRequestException("Thiếu refresh token");
        }
        String cleanToken = refreshToken.startsWith("Bearer ") ? refreshToken.substring(7).trim() : refreshToken.trim();

        if (tokenRevocationService.isRevoked(cleanToken)) {
            throw new BadRequestException("Refresh token đã bị thu hồi. Vui lòng đăng nhập lại.");
        }

        String username;
        Date oldExpiration;
        try {
            username = jwtUtils.extractUsername(cleanToken);
            oldExpiration = jwtUtils.extractExpiration(cleanToken);
        } catch (Exception e) {
            throw new BadRequestException("Refresh token không hợp lệ hoặc đã hết hạn");
        }

        CustomUserDetails userDetails = (CustomUserDetails) userDetailsService.loadUserByUsername(username);
        validateAccountActive(userDetails.getNguoiDung());

        if (!jwtUtils.isRefreshTokenValid(cleanToken, userDetails)) {
            throw new BadRequestException("Refresh token không hợp lệ hoặc đã hết hạn");
        }

        // Thu hồi refresh token cũ và cấp cặp token mới (token rotation)
        tokenRevocationService.revokeToken(cleanToken, oldExpiration);
        return issueTokensAndBuildResponse(userDetails.getNguoiDung());
    }

    @Override
    @Transactional
    public void logout(String accessToken, String refreshToken) {
        revokeTokenSafely(accessToken);
        revokeTokenSafely(refreshToken);
    }

    @Override
    @Transactional
    public String forgotPassword(ForgotPasswordRequest request) {
        String identifier = request.getIdentifier() != null ? request.getIdentifier().trim() : "";
        if (identifier.isBlank()) {
            throw new BadRequestException("Vui lòng nhập tên đăng nhập hoặc email");
        }

        Optional<NguoiDung> optionalUser = nguoiDungRepository.findByTenDangNhapIgnoreCase(identifier)
                .or(() -> nguoiDungRepository.findByEmailIgnoreCase(identifier));

        if (optionalUser.isPresent()) {
            NguoiDung user = optionalUser.get();
            if (user.getNgayXoa() == null && Boolean.TRUE.equals(user.getTrangThai())) {
                if (user.getEmail() == null || user.getEmail().isBlank()) {
                    throw new BadRequestException("Tài khoản này chưa có địa chỉ email để nhận mã xác nhận.");
                }
                String otpCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
                user.setMaKhoiPhucMatKhau(passwordEncoder.encode(otpCode));
                user.setHanKhoiPhucMatKhau(LocalDateTime.now().plusMinutes(15));
                user.setNgayCapNhat(LocalDateTime.now());
                nguoiDungRepository.save(user);
                emailService.sendPasswordResetOtp(user.getEmail(), user.getHoTen(), otpCode, 15);
            }
        }

        // Thông báo trung tính để không làm lộ sự tồn tại tài khoản hay mã OTP
        return "Nếu tài khoản hợp lệ và đang hoạt động, mã xác nhận gồm 6 chữ số (có hiệu lực 15 phút) đã được gửi về email đăng ký của bạn. Vui lòng kiểm tra hộp thư đến hoặc thư mục Spam.";
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String identifier = request.getIdentifier().trim();
        if (!request.getMatKhauMoi().equals(request.getXacNhanMatKhauMoi())) {
            throw new BadRequestException("Mật khẩu xác nhận không trùng khớp");
        }

        NguoiDung user = nguoiDungRepository.findByTenDangNhapIgnoreCase(identifier)
                .or(() -> nguoiDungRepository.findByEmailIgnoreCase(identifier))
                .orElseThrow(() -> new BadRequestException("Thông tin tài khoản hoặc mã xác nhận không hợp lệ"));

        validateAccountActive(user);

        if (user.getMaKhoiPhucMatKhau() == null || user.getHanKhoiPhucMatKhau() == null
                || user.getHanKhoiPhucMatKhau().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Mã xác nhận đã hết hạn hoặc không tồn tại. Vui lòng gửi lại yêu cầu.");
        }

        if (!passwordEncoder.matches(request.getMaXacNhan().trim(), user.getMaKhoiPhucMatKhau())) {
            throw new BadRequestException("Mã xác nhận không chính xác");
        }

        user.setMatKhau(passwordEncoder.encode(request.getMatKhauMoi()));
        user.setCoMatKhau(true);
        user.setNhaCungCapDangNhap(user.isGoogleLinked() ? "LOCAL_GOOGLE" : "LOCAL");
        user.setMaKhoiPhucMatKhau(null);
        user.setHanKhoiPhucMatKhau(null);
        user.setTokenVersion(user.getSafeTokenVersion() + 1);
        user.setNgayCapNhat(LocalDateTime.now());
        nguoiDungRepository.save(user);
    }

    public AuthResponse issueTokensAndBuildResponse(NguoiDung nguoiDung) {
        CustomUserDetails userDetails = new CustomUserDetails(nguoiDung);
        String accessToken = jwtUtils.generateToken(userDetails);
        String refreshToken = jwtUtils.generateRefreshToken(userDetails);
        return buildAuthResponse(nguoiDung, accessToken, refreshToken);
    }

    public AuthResponse buildAuthResponse(NguoiDung nguoiDung, String accessToken, String refreshToken) {
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .id(nguoiDung.getId())
                .nguoiDungId(nguoiDung.getId())
                .tenDangNhap(nguoiDung.getTenDangNhap())
                .email(nguoiDung.getEmail())
                .hoTen(nguoiDung.getHoTen())
                .soDienThoai(nguoiDung.getSoDienThoai())
                .diaChi(nguoiDung.getDiaChi())
                .ngaySinh(nguoiDung.getNgaySinh())
                .gioiTinh(nguoiDung.getGioiTinh())
                .vaiTro(nguoiDung.getVaiTro())
                .trangThai(nguoiDung.getTrangThai())
                .anhDaiDien(nguoiDung.getAnhDaiDien())
                .daLienKetGoogle(nguoiDung.isGoogleLinked())
                .googleEmail(nguoiDung.getGoogleEmail())
                .nhaCungCapDangNhap(
                        nguoiDung.getNhaCungCapDangNhap() != null ? nguoiDung.getNhaCungCapDangNhap() : "LOCAL")
                .coMatKhau(nguoiDung.hasLocalPassword())
                .build();
    }

    private void validateAccountActive(NguoiDung nguoiDung) {
        if (nguoiDung.getNgayXoa() != null) {
            throw new BadRequestException("Tài khoản không tồn tại hoặc đã bị xóa khỏi hệ thống.");
        }
        if (!Boolean.TRUE.equals(nguoiDung.getTrangThai())) {
            throw new BadRequestException(
                    "Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động. Vui lòng liên hệ quản trị viên.");
        }
    }

    private String resolveIdentifier(LoginRequest request) {
        if (request.getIdentifier() != null && !request.getIdentifier().isBlank()) {
            return request.getIdentifier().trim();
        }
        if (request.getTenDangNhap() != null && !request.getTenDangNhap().isBlank()) {
            return request.getTenDangNhap().trim();
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            return request.getEmail().trim();
        }
        return "";
    }

    private String normalizeAndValidatePhone(String rawPhone) {
        return ValidationUtils.normalizeAndValidatePhone(rawPhone, false);
    }

    private String trimOrNull(String value) {
        if (value == null)
            return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String generateUniqueUsernameFromEmail(String email) {
        String prefix = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String base = prefix.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_]", "");
        if (base.length() < 3) {
            base = "petup_" + base;
        }
        if (base.length() > 36) {
            base = base.substring(0, 36);
        }

        String candidate = base;
        int attempt = 0;
        while (nguoiDungRepository.existsByTenDangNhapIgnoreCase(candidate)) {
            attempt++;
            int suffix = 100 + SECURE_RANDOM.nextInt(9000);
            candidate = base + "_" + suffix;
            if (attempt > 20) {
                candidate = "user_" + System.currentTimeMillis();
                break;
            }
        }
        return candidate;
    }

    private void revokeTokenSafely(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        String token = rawToken.startsWith("Bearer ") ? rawToken.substring(7).trim() : rawToken.trim();
        if (token.isEmpty()) {
            return;
        }
        try {
            Date exp = jwtUtils.extractExpiration(token);
            tokenRevocationService.revokeToken(token, exp);
        } catch (Exception ignored) {
            // Token đã hết hạn hoặc không hợp lệ -> bỏ qua an toàn, không log raw token
        }
    }
}
