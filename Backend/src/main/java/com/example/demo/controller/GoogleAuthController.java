package com.example.demo.controller;

import com.example.demo.entity.Resident;
import com.example.demo.entity.User;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.GoogleTokenVerifier;
import com.example.demo.service.GoogleTokenVerifier.GoogleUser;
import com.example.demo.service.GoogleTokenVerifier.InvalidGoogleTokenException;
import com.example.demo.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Đăng nhập bằng tài khoản Google. Chỉ đăng nhập vào tài khoản BlueMoon đã có sẵn và có cùng email
 * với tài khoản Google; không tự tạo tài khoản mới (cư dân vẫn đăng ký và được Ban quản lý duyệt như cũ).
 */
@RestController
@RequestMapping("/api/auth/google")
public class GoogleAuthController {

    private final GoogleTokenVerifier verifier;
    private final ResidentRepository residentRepository;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public GoogleAuthController(GoogleTokenVerifier verifier, ResidentRepository residentRepository,
                                UserRepository userRepository, JwtService jwtService) {
        this.verifier = verifier;
        this.residentRepository = residentRepository;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    /** Client ID là thông tin công khai; giao diện dùng nó để hiện nút đăng nhập Google. */
    @GetMapping("/client-id")
    public Map<String, Object> clientId() {
        return Map.of("enabled", verifier.isConfigured(), "clientId", verifier.getClientId());
    }

    @PostMapping
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        if (!verifier.isConfigured()) {
            return error(HttpStatus.SERVICE_UNAVAILABLE, "Đăng nhập Google chưa được cấu hình trên máy chủ (thiếu GOOGLE_CLIENT_ID)");
        }
        GoogleUser googleUser;
        try {
            googleUser = verifier.verify(body == null ? null : body.get("credential"));
        } catch (InvalidGoogleTokenException e) {
            return error(HttpStatus.UNAUTHORIZED, e.getMessage());
        }

        Resident resident = residentRepository.findFirstByEmailIgnoreCase(googleUser.email());
        User user = resident == null ? null : userRepository.findByResidentId(resident.getId());
        if (user == null) {
            return error(HttpStatus.NOT_FOUND, "Email " + googleUser.email()
                    + " chưa có tài khoản BlueMoon. Hãy đăng ký tài khoản với email này trước.");
        }
        if (!user.isActivation()) {
            return error(HttpStatus.FORBIDDEN, user.isAwaitingApproval()
                    ? "Tài khoản đang chờ Ban quản lý duyệt. Bạn sẽ đăng nhập được sau khi được kích hoạt."
                    : "Tài khoản đã bị vô hiệu hóa, hãy liên hệ Ban quản lý");
        }
        return ResponseEntity.ok(jwtService.generateToken(user.getName(), "ROLE_" + user.getRole()));
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}
