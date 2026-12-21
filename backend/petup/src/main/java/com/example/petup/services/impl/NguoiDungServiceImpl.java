package com.example.petup.services.impl;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.AdminCreateUserRequest;
import com.example.petup.dtos.request.ChangePasswordRequest;
import com.example.petup.dtos.request.NguoiDungRequest;
import com.example.petup.dtos.request.UpdateProfileRequest;
import com.example.petup.dtos.response.AuthResponse;
import com.example.petup.dtos.response.NguoiDungResponse;
import com.example.petup.entities.NguoiDung;
import com.example.petup.enums.VaiTro;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.services.NguoiDungService;
import com.example.petup.utils.JwtUtils;
import com.example.petup.utils.ValidationUtils;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NguoiDungServiceImpl implements NguoiDungService {

    private final NguoiDungRepository nguoiDungRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Override
    public List<NguoiDungResponse> getAll() {
        return nguoiDungRepository.findByNgayXoaIsNull()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NguoiDungResponse> filter(String keyword, VaiTro vaiTro, List<VaiTro> vaiTros,
                                          Boolean trangThai, Pageable pageable) {
        Specification<NguoiDung> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.isNull(root.get("ngayXoa")));

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null,
                    root.get("hoTen"), root.get("tenDangNhap"),
                    root.get("email"), root.get("soDienThoai"));

            if (vaiTro != null) {
                predicates.add(builder.equal(root.get("vaiTro"), vaiTro));
            }
            if (vaiTros != null && !vaiTros.isEmpty()) {
                predicates.add(root.get("vaiTro").in(vaiTros));
            }
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return nguoiDungRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    public NguoiDungResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    public NguoiDungResponse getProfile(String identifier) {
        String normalized = identifier != null ? identifier.trim() : "";
        NguoiDung nguoiDung = nguoiDungRepository.findByTenDangNhapIgnoreCase(normalized)
                .or(() -> nguoiDungRepository.findByEmailIgnoreCase(normalized))
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "identifier", identifier));
        return toResponse(nguoiDung);
    }

    @Override
    @Transactional
    public NguoiDungResponse createByAdmin(AdminCreateUserRequest request) {
        String tenDangNhap = request.getTenDangNhap().trim().toLowerCase(Locale.ROOT);
        String email = ValidationUtils.normalizeAndValidateEmail(request.getEmail(), true);
        String hoTen = request.getHoTen().trim();

        if (nguoiDungRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("Email đã được sử dụng: " + email);
        }
        if (nguoiDungRepository.existsByTenDangNhapIgnoreCase(tenDangNhap)) {
            throw new BadRequestException("Tên đăng nhập đã tồn tại: " + tenDangNhap);
        }

        String phone = normalizeAndValidatePhone(request.getSoDienThoai());

        NguoiDung nguoiDung = NguoiDung.builder()
                .tenDangNhap(tenDangNhap)
                .email(email)
                .matKhau(passwordEncoder.encode(request.getMatKhau()))
                .hoTen(hoTen)
                .soDienThoai(phone)
                .diaChi(trimOrNull(request.getDiaChi()))
                .ngaySinh(request.getNgaySinh())
                .gioiTinh(trimOrNull(request.getGioiTinh()))
                .vaiTro(request.getVaiTro() != null ? request.getVaiTro() : VaiTro.KHACH_HANG)
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : true)
                .nhaCungCapDangNhap("LOCAL")
                .coMatKhau(true)
                .tokenVersion(0)
                .ngayTao(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();

        return toResponse(nguoiDungRepository.save(nguoiDung));
    }

    @Override
    @Transactional
    public NguoiDungResponse update(UUID id, NguoiDungRequest request) {
        NguoiDung nguoiDung = findById(id);

        if (request.getHoTen() != null) {
            if (request.getHoTen().trim().isEmpty()) {
                throw new BadRequestException("Họ tên không được để trống");
            }
            nguoiDung.setHoTen(request.getHoTen().trim());
        }
        if (request.getSoDienThoai() != null) {
            nguoiDung.setSoDienThoai(normalizeAndValidatePhone(request.getSoDienThoai()));
        }
        if (request.getDiaChi() != null) {
            nguoiDung.setDiaChi(trimOrNull(request.getDiaChi()));
        }
        if (request.getNgaySinh() != null) {
            if (request.getNgaySinh().isAfter(LocalDate.now())) {
                throw new BadRequestException("Ngày sinh không được lớn hơn ngày hiện tại");
            }
            nguoiDung.setNgaySinh(request.getNgaySinh());
        }
        if (request.getGioiTinh() != null) {
            nguoiDung.setGioiTinh(trimOrNull(request.getGioiTinh()));
        }
        if (request.getVaiTro() != null) {
            nguoiDung.setVaiTro(request.getVaiTro());
        }
        if (request.getTrangThai() != null) {
            nguoiDung.setTrangThai(request.getTrangThai());
            if (!Boolean.TRUE.equals(request.getTrangThai())) {
                // Vô hiệu hóa token cũ ngay lập tức khi tài khoản bị khóa/ngừng hoạt động
                nguoiDung.setTokenVersion(nguoiDung.getSafeTokenVersion() + 1);
            }
        }
        if (request.getAnhDaiDien() != null) {
            nguoiDung.setAnhDaiDien(trimOrNull(request.getAnhDaiDien()));
        }

        nguoiDung.setNgayCapNhat(LocalDateTime.now());
        return toResponse(nguoiDungRepository.save(nguoiDung));
    }

    @Override
    @Transactional
    public NguoiDungResponse updateOwnProfile(UUID userId, UpdateProfileRequest request) {
        NguoiDung nguoiDung = findById(userId);
        if (nguoiDung.getNgayXoa() != null || !Boolean.TRUE.equals(nguoiDung.getTrangThai())) {
            throw new BadRequestException("Tài khoản không còn hoạt động");
        }

        if (request.getNgaySinh() != null && request.getNgaySinh().isAfter(LocalDate.now())) {
            throw new BadRequestException("Ngày sinh không được lớn hơn ngày hiện tại");
        }

        nguoiDung.setHoTen(request.getHoTen().trim());
        nguoiDung.setSoDienThoai(normalizeAndValidatePhone(request.getSoDienThoai()));
        nguoiDung.setDiaChi(trimOrNull(request.getDiaChi()));
        nguoiDung.setNgaySinh(request.getNgaySinh());
        nguoiDung.setGioiTinh(trimOrNull(request.getGioiTinh()));
        if (request.getAnhDaiDien() != null) {
            nguoiDung.setAnhDaiDien(trimOrNull(request.getAnhDaiDien()));
        }

        // Tuyệt đối không cho chỉnh sửa id, email, tenDangNhap, vaiTro, trangThai, googleId
        nguoiDung.setNgayCapNhat(LocalDateTime.now());
        return toResponse(nguoiDungRepository.save(nguoiDung));
    }

    @Override
    @Transactional
    public AuthResponse changeOwnPassword(UUID userId, ChangePasswordRequest request) {
        NguoiDung nguoiDung = findById(userId);
        if (nguoiDung.getNgayXoa() != null || !Boolean.TRUE.equals(nguoiDung.getTrangThai())) {
            throw new BadRequestException("Tài khoản không còn hoạt động");
        }

        if (!request.getMatKhauMoi().equals(request.getXacNhanMatKhauMoi())) {
            throw new BadRequestException("Mật khẩu xác nhận không trùng khớp");
        }
        if (request.getMatKhauMoi().trim().length() < 6) {
            throw new BadRequestException("Mật khẩu mới phải có ít nhất 6 ký tự");
        }

        boolean hasExistingPassword = nguoiDung.hasLocalPassword();
        if (hasExistingPassword) {
            if (request.getMatKhauCu() == null || request.getMatKhauCu().isEmpty()) {
                throw new BadRequestException("Vui lòng nhập mật khẩu hiện tại");
            }
            if (!passwordEncoder.matches(request.getMatKhauCu(), nguoiDung.getMatKhau())) {
                throw new BadRequestException("Mật khẩu hiện tại không chính xác");
            }
            if (passwordEncoder.matches(request.getMatKhauMoi(), nguoiDung.getMatKhau())) {
                throw new BadRequestException("Mật khẩu mới không được trùng với mật khẩu hiện tại");
            }
        }

        nguoiDung.setMatKhau(passwordEncoder.encode(request.getMatKhauMoi()));
        nguoiDung.setCoMatKhau(true);
        nguoiDung.setNhaCungCapDangNhap(nguoiDung.isGoogleLinked() ? "LOCAL_GOOGLE" : "LOCAL");
        // Tăng tokenVersion để đăng xuất các phiên cũ trên thiết bị khác, cấp token mới cho phiên hiện tại
        nguoiDung.setTokenVersion(nguoiDung.getSafeTokenVersion() + 1);
        nguoiDung.setNgayCapNhat(LocalDateTime.now());
        nguoiDung = nguoiDungRepository.save(nguoiDung);

        CustomUserDetails userDetails = new CustomUserDetails(nguoiDung);
        String newAccessToken = jwtUtils.generateToken(userDetails);
        String newRefreshToken = jwtUtils.generateRefreshToken(userDetails);

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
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
                .nhaCungCapDangNhap(nguoiDung.getNhaCungCapDangNhap())
                .coMatKhau(nguoiDung.hasLocalPassword())
                .build();
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        NguoiDung nguoiDung = findById(id);
        nguoiDung.setNgayXoa(LocalDateTime.now());
        nguoiDung.setTrangThai(false);
        nguoiDung.setTokenVersion(nguoiDung.getSafeTokenVersion() + 1);
        nguoiDungRepository.save(nguoiDung);
    }

    @Override
    @Transactional
    public void changePassword(UUID id, String matKhauCu, String matKhauMoi) {
        NguoiDung nguoiDung = findById(id);
        if (matKhauMoi == null || matKhauMoi.length() < 6) {
            throw new BadRequestException("Mật khẩu mới phải có ít nhất 6 ký tự");
        }
        if (nguoiDung.hasLocalPassword()) {
            if (matKhauCu == null || !passwordEncoder.matches(matKhauCu, nguoiDung.getMatKhau())) {
                throw new BadRequestException("Mật khẩu cũ không chính xác");
            }
        }
        nguoiDung.setMatKhau(passwordEncoder.encode(matKhauMoi));
        nguoiDung.setCoMatKhau(true);
        nguoiDung.setNhaCungCapDangNhap(nguoiDung.isGoogleLinked() ? "LOCAL_GOOGLE" : "LOCAL");
        nguoiDung.setTokenVersion(nguoiDung.getSafeTokenVersion() + 1);
        nguoiDung.setNgayCapNhat(LocalDateTime.now());
        nguoiDungRepository.save(nguoiDung);
    }

    private NguoiDung findById(UUID id) {
        return nguoiDungRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", id));
    }

    private String normalizeAndValidatePhone(String rawPhone) {
        return ValidationUtils.normalizeAndValidatePhone(rawPhone, false);
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public NguoiDungResponse toResponse(NguoiDung n) {
        return NguoiDungResponse.builder()
                .id(n.getId())
                .tenDangNhap(n.getTenDangNhap())
                .email(n.getEmail())
                .hoTen(n.getHoTen())
                .soDienThoai(n.getSoDienThoai())
                .diaChi(n.getDiaChi())
                .ngaySinh(n.getNgaySinh())
                .gioiTinh(n.getGioiTinh())
                .vaiTro(n.getVaiTro())
                .trangThai(n.getTrangThai())
                .anhDaiDien(n.getAnhDaiDien())
                .daLienKetGoogle(n.isGoogleLinked())
                .googleEmail(n.getGoogleEmail())
                .nhaCungCapDangNhap(n.getNhaCungCapDangNhap() != null ? n.getNhaCungCapDangNhap() : "LOCAL")
                .coMatKhau(n.hasLocalPassword())
                .ngayTao(n.getNgayTao())
                .ngayCapNhat(n.getNgayCapNhat())
                .build();
    }
}
