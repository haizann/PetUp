package com.example.petup.services.impl;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.entities.NguoiDung;
import com.example.petup.repositories.NguoiDungRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final NguoiDungRepository nguoiDungRepository;

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String normalized = identifier != null ? identifier.trim() : "";
        NguoiDung nguoiDung = nguoiDungRepository.findByTenDangNhapIgnoreCase(normalized)
                .or(() -> nguoiDungRepository.findByEmailIgnoreCase(normalized))
                .orElseThrow(() -> new UsernameNotFoundException(
                        "Không tìm thấy người dùng với thông tin đăng nhập đã cung cấp"));
        return new CustomUserDetails(nguoiDung);
    }
}
