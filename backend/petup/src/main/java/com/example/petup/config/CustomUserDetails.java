package com.example.petup.config;

import com.example.petup.entities.NguoiDung;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class CustomUserDetails implements UserDetails {

    private final NguoiDung nguoiDung;

    public CustomUserDetails(NguoiDung nguoiDung) {
        this.nguoiDung = nguoiDung;
    }

    public NguoiDung getNguoiDung() {
        return nguoiDung;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        if (nguoiDung.getVaiTro() == null) {
            return List.of(new SimpleGrantedAuthority("ROLE_KHACH_HANG"));
        }
        return List.of(new SimpleGrantedAuthority("ROLE_" + nguoiDung.getVaiTro().name()));
    }

    @Override
    public String getPassword() {
        return nguoiDung.getMatKhau() != null ? nguoiDung.getMatKhau() : "";
    }

    @Override
    public String getUsername() {
        return nguoiDung.getTenDangNhap() != null && !nguoiDung.getTenDangNhap().isBlank()
                ? nguoiDung.getTenDangNhap()
                : nguoiDung.getEmail();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return nguoiDung.getNgayXoa() == null && Boolean.TRUE.equals(nguoiDung.getTrangThai());
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return nguoiDung.getNgayXoa() == null && Boolean.TRUE.equals(nguoiDung.getTrangThai());
    }
}
