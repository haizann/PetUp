package com.example.petup.services.impl;

import com.example.petup.dtos.response.ChatMessageResponse;
import com.example.petup.dtos.response.ChatRoomResponse;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Quản lý kết nối Server-Sent Events (SSE) đẩy tin nhắn realtime giữa Khách hàng và Nhân viên.
 */
@Component
public class ChatRealtimeHub {

    private final Map<UUID, CopyOnWriteArrayList<SseEmitter>> roomSubscribers = new ConcurrentHashMap<>();
    private final CopyOnWriteArrayList<SseEmitter> staffSubscribers = new CopyOnWriteArrayList<>();

    private final ScheduledExecutorService heartbeatExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "petup-chat-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public ChatRealtimeHub() {
        heartbeatExecutor.scheduleAtFixedRate(this::sendHeartbeat, 25, 25, TimeUnit.SECONDS);
    }

    public SseEmitter subscribeRoom(UUID roomId) {
        SseEmitter emitter = new SseEmitter(0L);
        CopyOnWriteArrayList<SseEmitter> list = roomSubscribers.computeIfAbsent(roomId, k -> new CopyOnWriteArrayList<>());
        list.add(emitter);

        Runnable cleanup = () -> removeRoomEmitter(roomId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());

        sendSafely(emitter, "connected", Map.of("scope", "room", "roomId", roomId.toString()), cleanup);
        return emitter;
    }

    public SseEmitter subscribeStaff() {
        SseEmitter emitter = new SseEmitter(0L);
        staffSubscribers.add(emitter);

        Runnable cleanup = () -> staffSubscribers.remove(emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());

        sendSafely(emitter, "connected", Map.of("scope", "staff"), cleanup);
        return emitter;
    }

    public void broadcastMessage(ChatRoomResponse room, ChatMessageResponse message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("room", room);
        payload.put("message", message);

        List<SseEmitter> roomList = roomSubscribers.get(room.getId());
        if (roomList != null) {
            for (SseEmitter emitter : roomList) {
                sendSafely(emitter, "message", payload, () -> removeRoomEmitter(room.getId(), emitter));
            }
        }

        for (SseEmitter emitter : staffSubscribers) {
            sendSafely(emitter, "message", payload, () -> staffSubscribers.remove(emitter));
        }
    }

    public void broadcastRoomUpdate(ChatRoomResponse room) {
        List<SseEmitter> roomList = roomSubscribers.get(room.getId());
        if (roomList != null) {
            for (SseEmitter emitter : roomList) {
                sendSafely(emitter, "room_update", room, () -> removeRoomEmitter(room.getId(), emitter));
            }
        }

        for (SseEmitter emitter : staffSubscribers) {
            sendSafely(emitter, "room_update", room, () -> staffSubscribers.remove(emitter));
        }
    }

    private void sendHeartbeat() {
        for (Map.Entry<UUID, CopyOnWriteArrayList<SseEmitter>> entry : roomSubscribers.entrySet()) {
            UUID roomId = entry.getKey();
            for (SseEmitter emitter : entry.getValue()) {
                try {
                    emitter.send(SseEmitter.event().comment("keepalive"));
                } catch (IOException | IllegalStateException ex) {
                    removeRoomEmitter(roomId, emitter);
                    completeQuietly(emitter);
                }
            }
        }
        for (SseEmitter emitter : staffSubscribers) {
            try {
                emitter.send(SseEmitter.event().comment("keepalive"));
            } catch (IOException | IllegalStateException ex) {
                staffSubscribers.remove(emitter);
                completeQuietly(emitter);
            }
        }
    }

    private void removeRoomEmitter(UUID roomId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> list = roomSubscribers.get(roomId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                roomSubscribers.remove(roomId, list);
            }
        }
    }

    private void sendSafely(SseEmitter emitter, String eventName, Object data, Runnable onFailure) {
        try {
            emitter.send(SseEmitter.event().name(eventName).data(data));
        } catch (IOException | IllegalStateException ex) {
            onFailure.run();
            completeQuietly(emitter);
        }
    }

    private void completeQuietly(SseEmitter emitter) {
        try {
            emitter.complete();
        } catch (Exception ignored) {
            // ignore
        }
    }

    @PreDestroy
    public void shutdown() {
        heartbeatExecutor.shutdownNow();
        for (CopyOnWriteArrayList<SseEmitter> list : roomSubscribers.values()) {
            for (SseEmitter emitter : list) {
                completeQuietly(emitter);
            }
        }
        roomSubscribers.clear();
        for (SseEmitter emitter : staffSubscribers) {
            completeQuietly(emitter);
        }
        staffSubscribers.clear();
    }
}
