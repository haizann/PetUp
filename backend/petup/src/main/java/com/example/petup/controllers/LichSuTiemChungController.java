package com.example.petup.controllers;

import com.example.petup.dtos.request.LichSuTiemChungRequest;
import com.example.petup.dtos.response.LichSuTiemChungResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.LichSuTiemChungService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/tiem-chung")
@RequiredArgsConstructor
public class LichSuTiemChungController {

    private final LichSuTiemChungService service;

    @PostMapping
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<LichSuTiemChungResponse>> ghiNhan(
            @Valid @RequestBody LichSuTiemChungRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Ghi nhận tiêm chủng thành công", service.ghiNhanTiemChung(request)));
    }

    @GetMapping("/thu-cung/{thuCungId}")
    public ResponseEntity<ApiResponse<List<LichSuTiemChungResponse>>> getByThuCung(
            @PathVariable UUID thuCungId) {
        return ResponseEntity.ok(ApiResponse.success(service.getByThuCung(thuCungId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<LichSuTiemChungResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(service.getById(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<Void>> xoa(@PathVariable UUID id) {
        service.xoa(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa thông tin tiêm chủng thành công", null));
    }
}
