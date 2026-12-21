package com.example.petup.services.impl;

import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Trung tâm đẩy thông báo đồng bộ dữ liệu thời gian thực (SSE) cho toàn bộ hệ thống.
 * Chỉ phát tín hiệu tên miền dữ liệu vừa thay đổi (không chứa dữ liệu nhạy cảm),
 * để các trang người dùng và quản trị tự động tải lại dữ liệu mới nhất mà không cần F5.
 */
@Component
public class DataSyncRealtimeHub {

    private final CopyOnWriteArrayList<SseEmitter> subscribers = new CopyOnWriteArrayList<>();

    private final ExecutorService dispatchExecutor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "petup-sync-dispatch");
        t.setDaemon(true);
        return t;
    });

    private final ScheduledExecutorService heartbeatExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "petup-sync-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public DataSyncRealtimeHub() {
        heartbeatExecutor.scheduleAtFixedRate(this::sendHeartbeat, 25, 25, TimeUnit.SECONDS);
    }

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(0L);
        subscribers.add(emitter);

        Runnable cleanup = () -> subscribers.remove(emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());

        sendSafely(emitter, "connected", Map.of(
                "status", "ok",
                "timestamp", Instant.now().toEpochMilli()
        ), cleanup);
        return emitter;
    }

    public void broadcast(Collection<String> domains, String method, String path) {
        if (domains == null || domains.isEmpty() || subscribers.isEmpty()) {
            return;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("domains", new ArrayList<>(domains));
        payload.put("method", method);
        payload.put("path", path);
        payload.put("timestamp", Instant.now().toEpochMilli());

        dispatchExecutor.execute(() -> {
            for (SseEmitter emitter : subscribers) {
                sendSafely(emitter, "sync", payload, () -> subscribers.remove(emitter));
            }
        });
    }

    private void sendHeartbeat() {
        if (subscribers.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : subscribers) {
            try {
                emitter.send(SseEmitter.event().comment("keepalive"));
            } catch (IOException | IllegalStateException ex) {
                subscribers.remove(emitter);
                completeQuietly(emitter);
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
        dispatchExecutor.shutdownNow();
        for (SseEmitter emitter : subscribers) {
            completeQuietly(emitter);
        }
        subscribers.clear();
    }
}
