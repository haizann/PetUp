package com.example.petup.services;

import com.example.petup.exceptions.BadRequestException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Xác minh chữ ký RS256 và toàn bộ OpenID Connect claims của Google ID Token
 * trực tiếp bằng Google JWKS public keys (không tin dữ liệu Frontend tự gửi).
 */
@Service
public class GoogleTokenVerifierService {

    private static final String GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com"
    );
    private static final long CLOCK_SKEW_SECONDS = 60L;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private final Map<String, PublicKey> cachedKeys = new ConcurrentHashMap<>();
    private volatile Instant cacheExpiresAt = Instant.EPOCH;

    @Value("${google.oauth.client-id:}")
    private String googleClientId;

    public record GoogleUserInfo(
            String googleId,
            String email,
            boolean emailVerified,
            String fullName,
            String pictureUrl
    ) {}

    public boolean isConfigured() {
        return googleClientId != null && !googleClientId.isBlank();
    }

    public String getConfiguredClientId() {
        return isConfigured() ? googleClientId.trim() : "";
    }

    public GoogleUserInfo verifyIdToken(String idToken) {
        if (!isConfigured()) {
            throw new BadRequestException(
                    "Đăng nhập Google chưa được cấu hình trên máy chủ (thiếu google.oauth.client-id).");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new BadRequestException("Thiếu Google ID Token để xác thực.");
        }

        String[] parts = idToken.trim().split("\\.");
        if (parts.length != 3) {
            throw new BadRequestException("Google ID Token không hợp lệ.");
        }

        try {
            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            byte[] signatureBytes = Base64.getUrlDecoder().decode(parts[2]);

            JsonNode header = objectMapper.readTree(headerBytes);
            JsonNode payload = objectMapper.readTree(payloadBytes);

            String alg = header.path("alg").asText("");
            String kid = header.path("kid").asText("");
            if (!"RS256".equals(alg) || kid.isBlank()) {
                throw new BadRequestException("Thuật toán hoặc khóa chữ ký Google ID Token không hợp lệ.");
            }

            PublicKey publicKey = resolveGooglePublicKey(kid);
            if (publicKey == null) {
                throw new BadRequestException("Không tìm thấy khóa công khai Google phù hợp để xác minh token.");
            }

            String signedContent = parts[0] + "." + parts[1];
            Signature verifier = Signature.getInstance("SHA256withRSA");
            verifier.initVerify(publicKey);
            verifier.update(signedContent.getBytes(StandardCharsets.US_ASCII));
            if (!verifier.verify(signatureBytes)) {
                throw new BadRequestException("Chữ ký Google ID Token không hợp lệ.");
            }

            // Kiểm tra iss
            String iss = payload.path("iss").asText("");
            if (!VALID_ISSUERS.contains(iss)) {
                throw new BadRequestException("Nguồn phát hành (issuer) của Google token không hợp lệ.");
            }

            // Kiểm tra aud phải khớp đúng Google OAuth Client ID của PetUp
            String aud = payload.path("aud").asText("");
            if (!googleClientId.trim().equals(aud)) {
                throw new BadRequestException("Google token không dành cho ứng dụng PetUp.");
            }

            // Kiểm tra exp / nbf
            long nowEpoch = Instant.now().getEpochSecond();
            long exp = payload.path("exp").asLong(0L);
            if (exp <= nowEpoch - CLOCK_SKEW_SECONDS) {
                throw new BadRequestException("Phiên xác thực Google đã hết hạn. Vui lòng thử lại.");
            }

            long nbf = payload.path("nbf").asLong(0L);
            if (nbf > 0 && nbf > nowEpoch + CLOCK_SKEW_SECONDS) {
                throw new BadRequestException("Google token chưa đến thời gian có hiệu lực.");
            }

            String sub = payload.path("sub").asText("").trim();
            String email = payload.path("email").asText("").trim().toLowerCase();
            boolean emailVerified = payload.path("email_verified").asBoolean(false);
            String name = payload.path("name").asText("").trim();
            String picture = payload.path("picture").asText("").trim();

            if (sub.isBlank() || email.isBlank()) {
                throw new BadRequestException("Google token không chứa đủ thông tin định danh tài khoản.");
            }
            if (!emailVerified) {
                throw new BadRequestException("Email tài khoản Google chưa được xác minh nên không thể đăng nhập.");
            }

            return new GoogleUserInfo(sub, email, true, name, picture);
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new BadRequestException("Xác minh Google ID Token thất bại. Vui lòng đăng nhập lại.");
        }
    }

    private PublicKey resolveGooglePublicKey(String kid) {
        if (Instant.now().isBefore(cacheExpiresAt) && cachedKeys.containsKey(kid)) {
            return cachedKeys.get(kid);
        }
        refreshGoogleJwks();
        return cachedKeys.get(kid);
    }

    private synchronized void refreshGoogleJwks() {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(GOOGLE_JWKS_URL))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new BadRequestException("Không thể kết nối máy chủ xác thực Google.");
            }

            JsonNode jwks = objectMapper.readTree(response.body());
            JsonNode keys = jwks.path("keys");
            if (!keys.isArray()) {
                throw new BadRequestException("Dữ liệu khóa công khai Google không hợp lệ.");
            }

            Map<String, PublicKey> freshKeys = new ConcurrentHashMap<>();
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");

            for (JsonNode keyNode : keys) {
                if (!"RSA".equals(keyNode.path("kty").asText())) {
                    continue;
                }
                String keyId = keyNode.path("kid").asText("");
                String n = keyNode.path("n").asText("");
                String e = keyNode.path("e").asText("");
                if (keyId.isBlank() || n.isBlank() || e.isBlank()) {
                    continue;
                }
                BigInteger modulus = new BigInteger(1, Base64.getUrlDecoder().decode(n));
                BigInteger exponent = new BigInteger(1, Base64.getUrlDecoder().decode(e));
                PublicKey pubKey = keyFactory.generatePublic(new RSAPublicKeySpec(modulus, exponent));
                freshKeys.put(keyId, pubKey);
            }

            cachedKeys.clear();
            cachedKeys.putAll(freshKeys);
            cacheExpiresAt = Instant.now().plus(Duration.ofHours(1));
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new BadRequestException("Không thể tải khóa công khai từ Google để xác minh đăng nhập.");
        }
    }
}
