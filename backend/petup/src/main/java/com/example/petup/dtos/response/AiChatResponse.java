package com.example.petup.dtos.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiChatResponse {
    private String reply;
    private List<String> suggestions;
    private String provider; // GEMINI | PETUP_SMART
    private String mode; // AI_DB_QUERY | AI_GENERAL | FALLBACK_DB
    private List<String> usedTools;
    private String diagnostic;
    private LocalDateTime timestamp;
}
