package com.example.petup.controllers;

/**
 * Package chứa các REST Controller.
 *
 * Quy tắc:
 *   - Dùng @RestController và @RequestMapping("/api/ten-resource")
 *   - Trả về ApiResponse<T> cho tất cả các endpoint
 *   - Dùng @Valid để validate request body
 *
 * Ví dụ:
 *   @RestController
 *   @RequestMapping("/api/nguoi-dung")
 *   public class NguoiDungController { ... }
 */
