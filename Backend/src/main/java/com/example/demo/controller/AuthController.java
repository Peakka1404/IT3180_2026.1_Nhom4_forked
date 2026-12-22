package com.example.demo.controller;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.AuthenticationException;
import com.example.demo.entity.User;
import com.example.demo.service.JwtService;
import com.example.demo.service.UserService;

import java.util.Collection;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@CrossOrigin
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(AuthenticationManager authenticationManager, JwtService jwtService,
                          UserService userService, PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User loginRequest) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginRequest.getUsername(), loginRequest.getPassword())
            );
        } catch (AuthenticationException e) {
            // Chỉ tiết lộ trạng thái tài khoản khi người gọi đã nhập đúng mật khẩu
            User user = userService.findByName(loginRequest.getUsername());
            if (user != null && !user.isActivation() && loginRequest.getPassword() != null
                    && passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
                String message = user.isAwaitingApproval()
                        ? "Tài khoản đang chờ Ban quản lý duyệt. Bạn sẽ đăng nhập được sau khi được kích hoạt."
                        : "Tài khoản đã bị vô hiệu hóa, hãy liên hệ Ban quản lý.";
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", message));
            }
            throw e;
        }
        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        Collection<? extends GrantedAuthority> authorities = userDetails.getAuthorities();
        String role = authorities.iterator().next().getAuthority(); 

        String jwt = jwtService.generateToken(userDetails.getUsername(), role);

        return ResponseEntity.ok(jwt);
    }
}
