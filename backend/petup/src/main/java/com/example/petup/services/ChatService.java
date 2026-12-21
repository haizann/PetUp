package com.example.petup.services;

import com.example.petup.dtos.response.ChatMessageResponse;
import com.example.petup.dtos.response.ChatRoomResponse;
import com.example.petup.entities.NguoiDung;

import java.util.List;
import java.util.UUID;

public interface ChatService {
    ChatRoomResponse getOrCreateCustomerRoom(NguoiDung customer);
    List<ChatRoomResponse> getAllRoomsForStaff();
    List<ChatMessageResponse> getMessages(UUID roomId, NguoiDung requester);
    ChatMessageResponse sendMessage(UUID roomId, NguoiDung sender, String content);
    ChatRoomResponse markAsRead(UUID roomId, NguoiDung reader);
    boolean canAccessRoom(UUID roomId, NguoiDung user);
    boolean isStaffUser(NguoiDung user);
}
