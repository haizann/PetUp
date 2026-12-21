package com.example.petup.services;

import com.example.petup.dtos.request.AdminCreateUserRequest;
import com.example.petup.dtos.request.ChangePasswordRequest;
import com.example.petup.dtos.request.NguoiDungRequest;
import com.example.petup.dtos.request.UpdateProfileRequest;
import com.example.petup.dtos.response.AuthResponse;
import com.example.petup.dtos.response.NguoiDungResponse;
import com.example.petup.enums.VaiTro;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface NguoiDungService {
    List<NguoiDungResponse> getAll();

    Page<NguoiDungResponse> filter(String keyword, VaiTro vaiTro, List<VaiTro> vaiTros, Boolean trangThai,
            Pageable pageable);

    NguoiDungResponse getById(UUID id);

    NguoiDungResponse getProfile(String identifier);

    NguoiDungResponse createByAdmin(AdminCreateUserRequest request);

    NguoiDungResponse update(UUID id, NguoiDungRequest request);

    NguoiDungResponse updateOwnProfile(UUID userId, UpdateProfileRequest request);

    AuthResponse changeOwnPassword(UUID userId, ChangePasswordRequest request);

    void delete(UUID id);

    void changePassword(UUID id, String matKhauCu, String matKhauMoi);
}
