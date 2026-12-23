package com.example.demo.service;

import com.example.demo.service.GoogleTokenVerifier.InvalidGoogleTokenException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class GoogleTokenVerifierTest {

    private static final String CLIENT_ID = "bluemoon-test.apps.googleusercontent.com";

    /** Thay lời gọi Google bằng dữ liệu tokeninfo giả. */
    private GoogleTokenVerifier verifierReturning(Map<String, Object> tokenInfo) {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier() {
            @Override
            protected JsonNode fetchTokenInfo(String idToken) {
                return tokenInfo == null ? null : new ObjectMapper().valueToTree(tokenInfo);
            }
        };
        ReflectionTestUtils.setField(verifier, "clientId", CLIENT_ID);
        return verifier;
    }

    private Map<String, Object> validInfo() {
        Map<String, Object> info = new HashMap<>();
        info.put("aud", CLIENT_ID);
        info.put("iss", "https://accounts.google.com");
        info.put("exp", String.valueOf(Instant.now().getEpochSecond() + 600));
        info.put("email", "CuDan01@Gmail.com");
        info.put("email_verified", "true");
        info.put("name", "Trần Quốc Bảo");
        return info;
    }

    @Test
    void acceptsValidTokenAndNormalisesEmail() {
        GoogleTokenVerifier.GoogleUser user = verifierReturning(validInfo()).verify("token");
        assertEquals("cudan01@gmail.com", user.email());
        assertEquals("Trần Quốc Bảo", user.name());
    }

    @Test
    void rejectsTokenIssuedForAnotherApp() {
        Map<String, Object> info = validInfo();
        info.put("aud", "other-app.apps.googleusercontent.com");
        assertThrows(InvalidGoogleTokenException.class, () -> verifierReturning(info).verify("token"));
    }

    @Test
    void rejectsExpiredOrUnverifiedOrUnknownIssuer() {
        Map<String, Object> expired = validInfo();
        expired.put("exp", String.valueOf(Instant.now().getEpochSecond() - 1));
        Map<String, Object> unverified = validInfo();
        unverified.put("email_verified", "false");
        Map<String, Object> issuer = validInfo();
        issuer.put("iss", "evil.example.com");

        assertThrows(InvalidGoogleTokenException.class, () -> verifierReturning(expired).verify("token"));
        assertThrows(InvalidGoogleTokenException.class, () -> verifierReturning(unverified).verify("token"));
        assertThrows(InvalidGoogleTokenException.class, () -> verifierReturning(issuer).verify("token"));
    }

    @Test
    void rejectsTokenGoogleDoesNotRecognise() {
        assertThrows(InvalidGoogleTokenException.class, () -> verifierReturning(null).verify("token"));
        assertThrows(InvalidGoogleTokenException.class, () -> verifierReturning(validInfo()).verify(" "));
    }

    @Test
    void notConfiguredWithoutClientId() {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier();
        ReflectionTestUtils.setField(verifier, "clientId", "");
        assertFalse(verifier.isConfigured());
        assertEquals("", verifier.getClientId());
    }
}
