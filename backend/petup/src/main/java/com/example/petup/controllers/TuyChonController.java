package com.example.petup.controllers;

import com.example.petup.enums.EnumLabelRegistry;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.payload.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tuy-chon")
public class TuyChonController {

    @GetMapping
    public ApiResponse<List<String>> danhSach() {
        return ApiResponse.success(List.copyOf(EnumLabelRegistry.names()));
    }

    @GetMapping("/tat-ca")
    public ApiResponse<java.util.Map<String, List<EnumLabelRegistry.Option>>> tatCa() {
        return ApiResponse.success(EnumLabelRegistry.allOptions());
    }

    @GetMapping("/{ten}")
    public ApiResponse<List<EnumLabelRegistry.Option>> layTheoTen(@PathVariable String ten) {
        List<EnumLabelRegistry.Option> options = EnumLabelRegistry.options(ten);
        if (options == null) {
            throw new ResourceNotFoundException("Tùy chọn không tồn tại: " + ten);
        }
        return ApiResponse.success(options);
    }
}
