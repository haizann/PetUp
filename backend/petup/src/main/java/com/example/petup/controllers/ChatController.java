package com.example.petup.controllers;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.dtos.request.AiChatRequest;
import com.example.petup.dtos.request.ChatMessageRequest;
import com.example.petup.dtos.response.AiChatResponse;
import com.example.petup.dtos.response.ChatMessageResponse;
import com.example.petup.dtos.response.ChatRoomResponse;
import com.example.petup.entities.NguoiDung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.payload.ApiResponse;
import com.example.petup.services.AiChatService;
import com.example.petup.services.ChatService;
import com.example.petup.services.TokenRevocationService;
import com.example.petup.services.impl.ChatRealtimeHub;
import com.example.petup.services.impl.UserDetailsServiceImpl;
import com.example.petup.utils.JwtUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final AiChatService aiChatService;
    private final ChatRealtimeHub realtimeHub;
    private final JwtUtils jwtUtils;
    private final UserDetailsServiceImpl userDetailsService;
    private final TokenRevocationService tokenRevocationService;

    /**
     * Chat AI công khai — hoạt động cho cả khách vãng lai và tài khoản đã đăng
     * nhập.
     */
    @PostMapping("/ai")
    public ResponseEntity<ApiResponse<AiChatResponse>> askAi(
            @Valid @RequestBody AiChatRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        NguoiDung currentUser = userDetails != null ? userDetails.getNguoiDung() : null;
        return ResponseEntity.ok(ApiResponse.success(aiChatService.ask(request, currentUser)));
    }

    /**
     * Khách hàng lấy hoặc tự động khởi tạo phòng chat hỗ trợ riêng với trung tâm.
     */
    @GetMapping("/my-room")
    public ResponseEntity<ApiResponse<ChatRoomResponse>> getMyRoom(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        NguoiDung user = requireUser(userDetails);
        return ResponseEntity.ok(ApiResponse.success(chatService.getOrCreateCustomerRoom(user)));
    }

    /** Nhân viên / Quản lý xem toàn bộ danh sách hội thoại khách hàng. */
    @GetMapping("/rooms")
    @PreAuthorize("hasAnyRole('ADMIN','QUAN_LY','NHAN_VIEN_CUU_TRO','NHAN_VIEN_CUA_HANG','BAC_SI_THU_Y')")
    public ResponseEntity<ApiResponse<List<ChatRoomResponse>>> getAllRooms() {
        return ResponseEntity.ok(ApiResponse.success(chatService.getAllRoomsForStaff()));
    }

    /** Lấy lịch sử tin nhắn trong một phòng chat. */
    @GetMapping("/rooms/{roomId}/messages")
    public ResponseEntity<ApiResponse<List<ChatMessageResponse>>> getMessages(
            @PathVariable UUID roomId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        NguoiDung user = requireUser(userDetails);
        return ResponseEntity.ok(ApiResponse.success(chatService.getMessages(roomId, user)));
    }

    /**
     * Gửi tin nhắn mới (tự động lưu DB và đẩy realtime qua SSE tới các bên liên
     * quan).
     */
    @PostMapping("/rooms/{roomId}/messages")
    public ResponseEntity<ApiResponse<ChatMessageResponse>> sendMessage(
            @PathVariable UUID roomId,
            @Valid @RequestBody ChatMessageRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        NguoiDung user = requireUser(userDetails);
        ChatMessageResponse saved = chatService.sendMessage(roomId, user, request.getNoiDung());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đã gửi tin nhắn", saved));
    }

    /** Đánh dấu đã đọc các tin nhắn chưa đọc của phòng chat. */
    @PatchMapping("/rooms/{roomId}/read")
    public ResponseEntity<ApiResponse<ChatRoomResponse>> markAsRead(
            @PathVariable UUID roomId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        NguoiDung user = requireUser(userDetails);
        return ResponseEntity.ok(ApiResponse.success(chatService.markAsRead(roomId, user)));
    }

    /**
     * Luồng SSE realtime:
     * - scope=room&roomId={uuid}&token={jwt} : Khách hàng hoặc nhân viên nghe tin
     * nhắn của 1 phòng
     * - scope=staff&token={jwt} : Nhân viên nghe toàn bộ tin nhắn mới của mọi phòng
     */
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(
            @RequestParam String token,
            @RequestParam(defaultValue = "room") String scope,
            @RequestParam(required = false) UUID roomId) {
        NguoiDung user = authenticateStreamToken(token);

        if ("staff".equalsIgnoreCase(scope)) {
            if (!chatService.isStaffUser(user)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ nhân viên mới có quyền nghe luồng hỗ trợ");
            }
            return realtimeHub.subscribeStaff();
        }

        if (roomId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu mã phòng chat");
        }
        if (!chatService.canAccessRoom(roomId, user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không có quyền truy cập phòng chat này");
        }
        return realtimeHub.subscribeRoom(roomId);
    }

    private NguoiDung requireUser(CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getNguoiDung() == null) {
            throw new BadRequestException("Vui lòng đăng nhập để sử dụng chat trực tuyến");
        }
        return userDetails.getNguoiDung();
    }

    private NguoiDung authenticateStreamToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Thiếu token xác thực");
        }
        String cleanToken = rawToken.startsWith("Bearer ") ? rawToken.substring(7).trim() : rawToken.trim();
        if (tokenRevocationService.isRevoked(cleanToken)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn");
        }
        try {
            String username = jwtUtils.extractUsername(cleanToken);
            CustomUserDetails details = (CustomUserDetails) userDetailsService.loadUserByUsername(username);
            if (!jwtUtils.isTokenValid(cleanToken, details) || details.getNguoiDung() == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ");
            }
            return details.getNguoiDung();
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Không thể xác thực phiên chat");
        }
    }
}
