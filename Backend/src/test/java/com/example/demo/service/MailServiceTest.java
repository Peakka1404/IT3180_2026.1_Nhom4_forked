package com.example.demo.service;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayInputStream;
import java.util.Base64;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

class MailServiceTest {

    private MailService service(String smtpUser, String fromAddress) {
        MailService s = new MailService();
        ReflectionTestUtils.setField(s, "mailSender", new JavaMailSenderImpl());
        ReflectionTestUtils.setField(s, "senderAddress", smtpUser);
        ReflectionTestUtils.setField(s, "fromAddress", fromAddress);
        ReflectionTestUtils.setField(s, "senderName", "BlueMoon SE04");
        return s;
    }

    @Test
    void fromAddressOverridesSmtpUser() {
        assertThat(service("me@gmail.com", "bluemoonse04.noreply@gmail.com").effectiveFromAddress())
                .isEqualTo("bluemoonse04.noreply@gmail.com");
        assertThat(service("me@gmail.com", "").effectiveFromAddress()).isEqualTo("me@gmail.com");
    }

    @Test
    void gmailApiIsUsedOnlyWhenAllCredentialsAreSet() {
        MailService s = service("me@gmail.com", "");
        assertThat(s.gmailApiEnabled()).isFalse();
        ReflectionTestUtils.setField(s, "gmailClientId", "id");
        ReflectionTestUtils.setField(s, "gmailClientSecret", "secret");
        assertThat(s.gmailApiEnabled()).isFalse();
        ReflectionTestUtils.setField(s, "gmailRefreshToken", "token");
        assertThat(s.gmailApiEnabled()).isTrue();
    }

    @Test
    void rawMessageDecodesBackToTheSameEmail() throws Exception {
        MailService s = service("me@gmail.com", "bluemoonse04.noreply@gmail.com");
        MimeMessage message = s.buildMessage("cu.dan@example.com", "[BlueMoon SE04] Mã xác minh OTP", "OTP 123456", "<b>123456</b>");

        String raw = MailService.toRaw(message);
        assertThat(raw).doesNotContain("+", "/", "=");

        MimeMessage decoded = new MimeMessage(Session.getInstance(new Properties()),
                new ByteArrayInputStream(Base64.getUrlDecoder().decode(raw)));
        assertThat(decoded.getSubject()).isEqualTo("[BlueMoon SE04] Mã xác minh OTP");
        assertThat(decoded.getFrom()[0].toString()).contains("BlueMoon SE04").contains("bluemoonse04.noreply@gmail.com");
        assertThat(decoded.getAllRecipients()[0].toString()).isEqualTo("cu.dan@example.com");
    }
}
