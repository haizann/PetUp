package com.example.petup.config;

import com.example.petup.services.impl.DataSyncRealtimeHub;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Tự động phát tín hiệu đồng bộ thời gian thực sau mọi thao tác thêm/sửa/xóa thành công
 * trên hệ thống API để toàn bộ trang người dùng và quản trị tự cập nhật mà không cần tải lại trang.
 */
@Component
@RequiredArgsConstructor
public class DataMutationBroadcastInterceptor implements HandlerInterceptor {

    private final DataSyncRealtimeHub dataSyncRealtimeHub;

    @Override
    public void afterCompletion(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler,
            Exception ex) {
        if (ex != null) {
            return;
        }
        String method = request.getMethod();
        if (!"POST".equalsIgnoreCase(method)
                && !"PUT".equalsIgnoreCase(method)
                && !"PATCH".equalsIgnoreCase(method)
                && !"DELETE".equalsIgnoreCase(method)) {
            return;
        }
        int status = response.getStatus();
        if (status < 200 || status >= 300) {
            return;
        }

        String path = request.getRequestURI();
        if (path == null || !path.startsWith("/api/")) {
            return;
        }

        // Bỏ qua các endpoint không làm thay đổi dữ liệu hiển thị chung
        if (path.startsWith("/api/auth/login")
                || path.startsWith("/api/auth/logout")
                || path.startsWith("/api/auth/google")
                || path.startsWith("/api/auth/refresh-token")
                || path.startsWith("/api/auth/forgot-password")
                || path.startsWith("/api/auth/reset-password")
                || path.startsWith("/api/chat/ai")
                || path.startsWith("/api/upload")) {
            return;
        }

        Set<String> domains = resolveDomains(path);
        if (!domains.isEmpty()) {
            dataSyncRealtimeHub.broadcast(domains, method, path);
        }
    }

    private Set<String> resolveDomains(String path) {
        Set<String> domains = new LinkedHashSet<>();

        if (path.startsWith("/api/san-pham")) {
            domains.add("products");
            domains.add("inventory");
        } else if (path.startsWith("/api/danh-muc")) {
            domains.add("categories");
            domains.add("products");
        } else if (path.startsWith("/api/phieu-nhap")) {
            domains.add("products");
            domains.add("inventory");
            domains.add("suppliers");
        } else if (path.startsWith("/api/nha-cung-cap")) {
            domains.add("suppliers");
            domains.add("inventory");
        } else if (path.startsWith("/api/thu-cung")) {
            domains.add("pets");
            domains.add("posts");
        } else if (path.startsWith("/api/bai-dang")) {
            domains.add("posts");
            domains.add("pets");
        } else if (path.startsWith("/api/ho-so-y-te")
                || path.startsWith("/api/lich-su-tiem-chung")
                || path.startsWith("/api/vac-xin")) {
            domains.add("medical");
            domains.add("pets");
            domains.add("posts");
        } else if (path.startsWith("/api/cau-hoi-khao-sat")) {
            domains.add("surveys");
        } else if (path.startsWith("/api/ho-so-nhan-nuoi")) {
            domains.add("adoptions");
            domains.add("pets");
            domains.add("posts");
            domains.add("handovers");
            domains.add("orders");
        } else if (path.startsWith("/api/phieu-ban-giao")) {
            domains.add("handovers");
            domains.add("adoptions");
            domains.add("reports");
            domains.add("pets");
            domains.add("posts");
            domains.add("orders");
        } else if (path.startsWith("/api/bao-cao")) {
            domains.add("reports");
            domains.add("pets");
            domains.add("handovers");
        } else if (path.startsWith("/api/don-hang")) {
            domains.add("orders");
            domains.add("products");
            domains.add("cart");
            domains.add("adoptions");
        } else if (path.startsWith("/api/gio-hang")) {
            domains.add("cart");
        } else if (path.startsWith("/api/don-ung-ho")) {
            domains.add("donations");
        } else if (path.startsWith("/api/nguoi-dung") || path.startsWith("/api/auth/")) {
            domains.add("users");
        } else if (path.startsWith("/api/chat")) {
            domains.add("chat");
        } else if (path.startsWith("/api/lien-he")) {
            domains.add("contacts");
        } else {
            domains.add("general");
        }

        return domains;
    }
}
