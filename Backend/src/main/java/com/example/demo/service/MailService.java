package com.example.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UnsupportedEncodingException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

/**
 * Gửi email của hệ thống với tên người gửi riêng (mặc định "BlueMoon SE04").
 * <ul>
 *   <li>Có GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN: gửi qua Gmail API (HTTPS).
 *       Dùng khi deploy, vì Render gói miễn phí chặn các cổng SMTP.</li>
 *   <li>Không có: gửi qua SMTP Gmail (MAIL_USERNAME/MAIL_PASSWORD), dùng khi chạy ở máy.</li>
 * </ul>
 * Địa chỉ người gửi là MAIL_FROM_ADDRESS nếu có, không thì MAIL_USERNAME.
 */
@Service
public class MailService {
    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String senderAddress;

    @Value("${app.mail.from-name:BlueMoon SE04}")
    private String senderName;

    @Value("${app.mail.from-address:}")
    private String fromAddress;

    @Value("${app.mail.gmail.client-id:}")
    private String gmailClientId;

    @Value("${app.mail.gmail.client-secret:}")
    private String gmailClientSecret;

    @Value("${app.mail.gmail.refresh-token:}")
    private String gmailRefreshToken;

    static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    static final String SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

    private static final int OTP_LENGTH = 6;
    private final SecureRandom secureRandom = new SecureRandom();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private HttpClient httpClient;
    private String accessToken;
    private Instant accessTokenExpiry = Instant.EPOCH;

    @Async
    public void sendOTP(String toEmail, String otp) {
        String subject = "[" + senderName + "] Mã xác minh OTP";
        String text = "Xin chào,\n\n"
                + "Mã OTP của bạn trên hệ thống BlueMoon là: " + otp + "\n"
                + "Mã có hiệu lực trong 5 phút và chỉ dùng được một lần.\n"
                + "Nếu bạn không yêu cầu mã này, hãy bỏ qua email.\n\n"
                + senderName + " - Ban quản lý chung cư BlueMoon";
        String html = "<div style=\"font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1b2559\">"
                + "<h2 style=\"color:#4318ff;margin-bottom:4px\">" + escape(senderName) + "</h2>"
                + "<p style=\"margin-top:0;color:#707eae\">Ban quản lý chung cư BlueMoon</p>"
                + "<p>Mã OTP của bạn là:</p>"
                + "<p style=\"font-size:32px;font-weight:bold;letter-spacing:8px;margin:12px 0\">" + escape(otp) + "</p>"
                + "<p>Mã có hiệu lực trong <b>5 phút</b> và chỉ dùng được một lần.</p>"
                + "<p style=\"color:#707eae;font-size:13px\">Nếu bạn không yêu cầu mã này, hãy bỏ qua email.</p>"
                + "</div>";
        send(toEmail, subject, text, html);
    }

    /** Gửi một email có cả bản chữ thường và bản HTML, từ tên người gửi của hệ thống. */
    public void send(String toEmail, String subject, String text, String html) {
        MimeMessage message = buildMessage(toEmail, subject, text, html);
        if (gmailApiEnabled()) {
            sendViaGmailApi(toEmail, message);
        } else {
            mailSender.send(message);
        }
    }

    boolean gmailApiEnabled() {
        return notBlank(gmailClientId) && notBlank(gmailClientSecret) && notBlank(gmailRefreshToken);
    }

    /** Địa chỉ người gửi: MAIL_FROM_ADDRESS nếu có, không thì hộp Gmail đăng nhập SMTP. */
    String effectiveFromAddress() {
        if (notBlank(fromAddress)) return fromAddress.trim();
        return senderAddress == null ? "" : senderAddress.trim();
    }

    MimeMessage buildMessage(String toEmail, String subject, String text, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            String from = effectiveFromAddress();
            if (!from.isBlank()) {
                helper.setFrom(new InternetAddress(from, senderName, "UTF-8"));
            }
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(text, html);
            return message;
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new MailSendException("Không tạo được email gửi tới " + toEmail, e);
        }
    }

    /** Thư MIME mã hóa base64url, đúng định dạng trường "raw" của Gmail API. */
    static String toRaw(MimeMessage message) throws IOException, MessagingException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        message.writeTo(out);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(out.toByteArray());
    }

    private void sendViaGmailApi(String toEmail, MimeMessage message) {
        try {
            String body = objectMapper.writeValueAsString(Map.of("raw", toRaw(message)));
            HttpRequest request = HttpRequest.newBuilder(URI.create(SEND_URL))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", "Bearer " + accessToken())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = client().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                throw new MailSendException("Gmail API từ chối gửi email tới " + toEmail
                        + " (HTTP " + response.statusCode() + "): " + response.body());
            }
        } catch (IOException | MessagingException e) {
            throw new MailSendException("Không gửi được email tới " + toEmail + " qua Gmail API", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new MailSendException("Bị ngắt khi gửi email tới " + toEmail, e);
        }
    }

    /** Lấy access token từ refresh token, dùng lại cho tới gần lúc hết hạn. */
    private synchronized String accessToken() throws IOException, InterruptedException {
        if (accessToken != null && Instant.now().isBefore(accessTokenExpiry.minusSeconds(60))) {
            return accessToken;
        }
        String form = "grant_type=refresh_token"
                + "&client_id=" + enc(gmailClientId.trim())
                + "&client_secret=" + enc(gmailClientSecret.trim())
                + "&refresh_token=" + enc(gmailRefreshToken.trim());
        HttpRequest request = HttpRequest.newBuilder(URI.create(TOKEN_URL))
                .timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        HttpResponse<String> response = client().send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new MailSendException("Không lấy được access token Gmail (HTTP " + response.statusCode()
                    + "). Kiểm tra GMAIL_CLIENT_ID/SECRET/REFRESH_TOKEN: " + response.body());
        }
        JsonNode json = objectMapper.readTree(response.body());
        accessToken = json.path("access_token").asText();
        accessTokenExpiry = Instant.now().plusSeconds(json.path("expires_in").asLong(3600));
        return accessToken;
    }

    private synchronized HttpClient client() {
        if (httpClient == null) {
            httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        }
        return httpClient;
    }

    private static String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value);
    }

    public String generateOTP() {
        StringBuilder otp = new StringBuilder();
        for (int i = 0; i < OTP_LENGTH; i++) {
            otp.append(secureRandom.nextInt(10)); // Sinh số từ 0-9
        }
        return otp.toString();
    }
}
