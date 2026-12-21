package com.example.petup.controllers;

import com.example.petup.dtos.request.VacXinRequest;
import com.example.petup.dtos.response.VacXinResponse;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.VacXinService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/vac-xin")
@RequiredArgsConstructor
public class VacXinController {

    private final VacXinService vacXinService;

    @PostMapping
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<VacXinResponse>> tao(@Valid @RequestBody VacXinRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm vắc xin thành công", vacXinService.tao(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<VacXinResponse>> capNhat(
            @PathVariable UUID id, @Valid @RequestBody VacXinRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật vắc xin thành công",
                vacXinService.capNhat(id, request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<VacXinResponse>>> getAll(
            @RequestParam(required = false) String loai) {
        return ResponseEntity.ok(ApiResponse.success(vacXinService.getAll(loai)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<VacXinResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(vacXinService.getById(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<Void>> xoa(@PathVariable UUID id) {
        vacXinService.xoa(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa vắc xin thành công", null));
    }
}
