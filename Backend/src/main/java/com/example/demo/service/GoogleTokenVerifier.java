package com.example.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;

/**
 * Xác minh ID token do nút "Đăng nhập với Google" (Google Identity Services) trả về.
 * Token được Google kiểm tra chữ ký qua endpoint tokeninfo; sau đó kiểm tra thêm token cấp cho
 * đúng ứng dụng (aud = GOOGLE_CLIENT_ID), đúng nhà phát hành, còn hạn và email đã được Google xác minh.
 */
@Service
public class GoogleTokenVerifier {

    private static final String TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo?id_token=";
    private static final Set<String> ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");

    /** Tạo khi cần lần đầu, để ứng dụng và test không phải mở kết nối mạng lúc khởi động. */
    private volatile HttpClient httpClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${app.google.client-id:}")
    private String clientId;

    public record GoogleUser(String email, String name) {
    }

    public static class InvalidGoogleTokenException extends RuntimeException {
        public InvalidGoogleTokenException(String message) {
            super(message);
        }
    }

    public boolean isConfigured() {
        return clientId != null && !clientId.isBlank();
    }

    public String getClientId() {
        return isConfigured() ? clientId : "";
    }

    public GoogleUser verify(String idToken) {
        if (idToken == null || idToken.isBlank()) {
            throw new InvalidGoogleTokenException("Thiếu thông tin đăng nhập Google");
        }
        JsonNode info = fetchTokenInfo(idToken);
        if (info == null || info.hasNonNull("error") || info.hasNonNull("error_description")) {
            throw new InvalidGoogleTokenException("Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn");
        }
        if (!clientId.equals(info.path("aud").asText())) {
            throw new InvalidGoogleTokenException("Token Google không được cấp cho ứng dụng BlueMoon");
        }
        if (!ISSUERS.contains(info.path("iss").asText())) {
            throw new InvalidGoogleTokenException("Token không do Google phát hành");
        }
        long exp = info.path("exp").asLong(0);
        if (exp <= Instant.now().getEpochSecond()) {
            throw new InvalidGoogleTokenException("Phiên đăng nhập Google đã hết hạn");
        }
        String email = info.path("email").asText("");
        if (email.isBlank() || !"true".equalsIgnoreCase(info.path("email_verified").asText())) {
            throw new InvalidGoogleTokenException("Email Google chưa được xác minh");
        }
        return new GoogleUser(email.toLowerCase(), info.path("name").asText(""));
    }

    private HttpClient httpClient() {
        if (httpClient == null) {
            synchronized (this) {
                if (httpClient == null) {
                    httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
                }
            }
        }
        return httpClient;
    }

    /** Gọi Google tokeninfo; tách riêng để test có thể thay bằng dữ liệu giả. */
    protected JsonNode fetchTokenInfo(String idToken) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(TOKENINFO_URL + URLEncoder.encode(idToken, StandardCharsets.UTF_8)))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return null;
            }
            return objectMapper.readTree(response.body());
        } catch (IOException e) {
            throw new InvalidGoogleTokenException("Không kết nối được tới Google để xác minh đăng nhập");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new InvalidGoogleTokenException("Xác minh đăng nhập Google bị gián đoạn");
        }
    }
}
