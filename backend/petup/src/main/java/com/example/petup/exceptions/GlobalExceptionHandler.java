package com.example.petup.exceptions;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

        // Xử lý ResourceNotFoundException (404)
        @ExceptionHandler(ResourceNotFoundException.class)
        public ResponseEntity<ErrorResponse> handleResourceNotFoundException(
                        ResourceNotFoundException ex, WebRequest request) {
                ErrorResponse error = ErrorResponse.builder()
                                .timestamp(LocalDateTime.now())
                                .status(HttpStatus.NOT_FOUND.value())
                                .error("Not Found")
                                .message(ex.getMessage())
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();
                return new ResponseEntity<>(error, HttpStatus.NOT_FOUND);
        }

        // Xử lý BadRequestException (400)
        @ExceptionHandler(BadRequestException.class)
        public ResponseEntity<ErrorResponse> handleBadRequestException(
                        BadRequestException ex, WebRequest request) {
                ErrorResponse error = ErrorResponse.builder()
                                .timestamp(LocalDateTime.now())
                                .status(HttpStatus.BAD_REQUEST.value())
                                .error("Bad Request")
                                .message(ex.getMessage())
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();
                return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
        }

        // Xử lý lỗi xác thực Spring Security (401 / 403)
        @ExceptionHandler({ BadCredentialsException.class, AuthenticationException.class })
        public ResponseEntity<ErrorResponse> handleAuthenticationException(
                        AuthenticationException ex, WebRequest request) {
                boolean isDisabled = ex instanceof DisabledException || ex instanceof LockedException;
                HttpStatus status = isDisabled ? HttpStatus.FORBIDDEN : HttpStatus.UNAUTHORIZED;
                String msg = isDisabled
                                ? "Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động. Vui lòng liên hệ quản trị viên."
                                : "Tên đăng nhập/email hoặc mật khẩu không chính xác";

                ErrorResponse error = ErrorResponse.builder()
                                .timestamp(LocalDateTime.now())
                                .status(status.value())
                                .error(status.getReasonPhrase())
                                .message(msg)
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();
                return new ResponseEntity<>(error, status);
        }

        // Xử lý lỗi trùng ràng buộc UNIQUE trong Database (400)
        @ExceptionHandler(DataIntegrityViolationException.class)
        public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(
                        DataIntegrityViolationException ex, WebRequest request) {
                ErrorResponse error = ErrorResponse.builder()
                                .timestamp(LocalDateTime.now())
                                .status(HttpStatus.BAD_REQUEST.value())
                                .error("Bad Request")
                                .message("Dữ liệu bị trùng lặp hoặc vi phạm ràng buộc hệ thống (ví dụ: email, tên đăng nhập hoặc tài khoản Google đã tồn tại).")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();
                return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
        }

        // Xử lý validation errors (400)
        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<Map<String, Object>> handleValidationExceptions(
                        MethodArgumentNotValidException ex, WebRequest request) {
                Map<String, String> fieldErrors = new LinkedHashMap<>();
                ex.getBindingResult().getAllErrors().forEach(err -> {
                        String fieldName = ((FieldError) err).getField();
                        String errorMessage = err.getDefaultMessage();
                        fieldErrors.putIfAbsent(fieldName, errorMessage);
                });

                String firstMessage = fieldErrors.values().stream().findFirst()
                                .orElse("Dữ liệu đầu vào không hợp lệ");

                Map<String, Object> response = new HashMap<>();
                response.put("success", false);
                response.put("timestamp", LocalDateTime.now());
                response.put("status", HttpStatus.BAD_REQUEST.value());
                response.put("error", "Validation Failed");
                response.put("message", firstMessage);
                response.put("fieldErrors", fieldErrors);
                response.put("path", request.getDescription(false).replace("uri=", ""));

                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }

        // Xử lý AccessDeniedException (403)
        @ExceptionHandler({ AccessDeniedException.class,
                        org.springframework.security.access.AccessDeniedException.class })
        public ResponseEntity<ErrorResponse> handleAccessDeniedException(
                        Exception ex, WebRequest request) {
                ErrorResponse error = ErrorResponse.builder()
                                .timestamp(LocalDateTime.now())
                                .status(HttpStatus.FORBIDDEN.value())
                                .error("Forbidden")
                                .message(ex.getMessage() != null && !ex.getMessage().isBlank()
                                                ? ex.getMessage()
                                                : "Bạn không có quyền thực hiện thao tác này")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();
                return new ResponseEntity<>(error, HttpStatus.FORBIDDEN);
        }

        // Xử lý tất cả exceptions còn lại (500)
        @ExceptionHandler(Exception.class)
        public ResponseEntity<ErrorResponse> handleGlobalException(
                        Exception ex, WebRequest request) {
                ErrorResponse error = ErrorResponse.builder()
                                .timestamp(LocalDateTime.now())
                                .status(HttpStatus.INTERNAL_SERVER_ERROR.value())
                                .error("Internal Server Error")
                                .message("Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();
                return new ResponseEntity<>(error, HttpStatus.INTERNAL_SERVER_ERROR);
        }
}
