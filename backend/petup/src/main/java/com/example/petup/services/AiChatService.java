package com.example.petup.services;

import com.example.petup.dtos.request.AiChatRequest;
import com.example.petup.dtos.response.AiChatResponse;
import com.example.petup.entities.NguoiDung;

public interface AiChatService {
    AiChatResponse ask(AiChatRequest request, NguoiDung currentUser);
}
