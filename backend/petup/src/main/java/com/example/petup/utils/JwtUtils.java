package com.example.petup.utils;

import com.example.petup.config.CustomUserDetails;
import com.example.petup.entities.NguoiDung;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;

@Component
public class JwtUtils {

    public static final String TOKEN_TYPE_ACCESS = "ACCESS";
    public static final String TOKEN_TYPE_REFRESH = "REFRESH";

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    @Value("${jwt.refresh-expiration}")
    private long refreshExpiration;

    // ===== Generate =====

    public String generateToken(UserDetails userDetails) {
        Map<String, Object> claims = buildUserClaims(userDetails, TOKEN_TYPE_ACCESS);
        return generateToken(claims, userDetails, jwtExpiration);
    }

    public String generateRefreshToken(UserDetails userDetails) {
        Map<String, Object> claims = buildUserClaims(userDetails, TOKEN_TYPE_REFRESH);
        return generateToken(claims, userDetails, refreshExpiration);
    }

    public String generateToken(Map<String, Object> extraClaims, UserDetails userDetails, long expiration) {
        return Jwts.builder()
                .claims(extraClaims)
                .id(UUID.randomUUID().toString())
                .subject(userDetails.getUsername())
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expiration))
                .signWith(getSigningKey())
                .compact();
    }

    private Map<String, Object> buildUserClaims(UserDetails userDetails, String tokenType) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("type", tokenType);
        if (userDetails instanceof CustomUserDetails custom && custom.getNguoiDung() != null) {
            NguoiDung user = custom.getNguoiDung();
            if (user.getId() != null) {
                claims.put("uid", user.getId().toString());
            }
            if (user.getVaiTro() != null) {
                claims.put("role", user.getVaiTro().name());
            }
            claims.put("tv", user.getSafeTokenVersion());
        }
        return claims;
    }

    // ===== Extract =====

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    public String extractTokenType(String token) {
        return extractClaim(token, claims -> claims.get("type", String.class));
    }

    public Integer extractTokenVersion(String token) {
        return extractClaim(token, claims -> claims.get("tv", Integer.class));
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        return claimsResolver.apply(extractAllClaims(token));
    }

    // ===== Validate =====

    public boolean isTokenValid(String token, UserDetails userDetails) {
        return isTokenValidForType(token, userDetails, TOKEN_TYPE_ACCESS);
    }

    public boolean isRefreshTokenValid(String token, UserDetails userDetails) {
        return isTokenValidForType(token, userDetails, TOKEN_TYPE_REFRESH);
    }

    private boolean isTokenValidForType(String token, UserDetails userDetails, String expectedType) {
        Claims claims = extractAllClaims(token);
        String username = claims.getSubject();
        Date expiration = claims.getExpiration();
        if (username == null || !username.equalsIgnoreCase(userDetails.getUsername())) {
            return false;
        }
        if (expiration == null || expiration.before(new Date())) {
            return false;
        }
        if (!userDetails.isEnabled()) {
            return false;
        }

        // Hỗ trợ cả token có claim type mới lẫn token cũ nếu chưa có claim type
        String tokenType = claims.get("type", String.class);
        if (tokenType != null && !expectedType.equals(tokenType)) {
            return false;
        }

        if (userDetails instanceof CustomUserDetails custom && custom.getNguoiDung() != null) {
            Integer tv = claims.get("tv", Integer.class);
            if (tv != null && tv != custom.getNguoiDung().getSafeTokenVersion()) {
                return false;
            }
        }
        return true;
    }

    // ===== Internal =====

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private SecretKey getSigningKey() {
        byte[] keyBytes = Decoders.BASE64.decode(secretKey);
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
