package com.example.demo.controller;

import com.example.demo.dto.NotificationRequestDTO;
import com.example.demo.entity.ManualNotification;
import com.example.demo.service.ManualNotificationService;
import com.example.demo.service.NotificationService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminNotificationController {

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private ManualNotificationService manualNotificationService;

    // Gửi thông báo thủ công cho danh sách resident
    @PostMapping("/send-noti")
    public ResponseEntity<?> sendNotification(@RequestBody NotificationRequestDTO request) {
        List<Long> residentIds = request.getResidentIds();
        String message = request.getMessage();

        if (residentIds == null || residentIds.isEmpty()) {
            return ResponseEntity.badRequest().body("Vui lòng chọn ít nhất một cư dân");
        }

        for (Long residentId : residentIds) {
            notificationService.createNotification(residentId, message, null, null);
        }

        manualNotificationService.createManualNotification(residentIds, message);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Đã gửi thông báo đến " + residentIds.size() + " cư dân");
        return ResponseEntity.ok(response);
    }

    // API xem toàn bộ thông báo thủ công đã gửi
    @GetMapping("/notifications/manual")
    public ResponseEntity<?> getAllManualNotifications() {
        List<ManualNotification> notifications = manualNotificationService.getAllManualNotifications();
        return ResponseEntity.ok(notifications);
    }
}
