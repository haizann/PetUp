package com.example.petup.dtos.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class AiChatRequest {

    @NotBlank(message = "Vui lòng nhập câu hỏi của bạn")
    @Size(max = 1500, message = "Câu hỏi không được vượt quá 1500 ký tự")
    private String message;

    private List<HistoryItem> history;

    @Getter
    @Setter
    public static class HistoryItem {
        private String role; // user | assistant
        private String content;
    }
}
