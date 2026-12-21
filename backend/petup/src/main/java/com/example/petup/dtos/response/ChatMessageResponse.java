package com.example.petup.dtos.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageResponse {
    private UUID id;
    private UUID phongChatId;
    private UUID nguoiGuiId;
    private String vaiTroGui;
    private String tenNguoiGui;
    private String noiDung;
    private boolean daDoc;
    private LocalDateTime ngayTao;
}
