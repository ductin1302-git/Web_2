package com.rainbowforest.userservice.controller;

import com.rainbowforest.userservice.entity.Notification;
import com.rainbowforest.userservice.entity.User;
import com.rainbowforest.userservice.repository.NotificationRepository;
import com.rainbowforest.userservice.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Notification>> getUserNotifications(@PathVariable Long userId) {
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return ResponseEntity.ok(notifications);
    }

    @GetMapping("/user/{userId}/unread-count")
    public ResponseEntity<Long> getUnreadCount(@PathVariable Long userId) {
        long count = notificationRepository.countByUserIdAndIsReadFalse(userId);
        return ResponseEntity.ok(count);
    }

    @PostMapping
    public ResponseEntity<Notification> createNotification(@RequestBody Notification notification) {
        normalize(notification);
        Notification saved = notificationRepository.save(notification);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/broadcast")
    public ResponseEntity<Map<String, Object>> broadcastNotification(@RequestBody Map<String, Object> body) {
        List<Notification> notifications = new ArrayList<>();
        for (User user : userRepository.findAll()) {
            if (user.getId() == null) {
                continue;
            }
            Notification notification = new Notification();
            notification.setUserId(user.getId());
            notification.setTitle(text(body.get("title"), "Thong bao moi tu SportZone"));
            notification.setMessage(text(body.get("message"), ""));
            notification.setType(text(body.get("type"), "SYSTEM"));
            notification.setLinkUrl(text(body.get("linkUrl"), null));
            notification.setActionText(text(body.get("actionText"), null));
            notification.setImageUrl(text(body.get("imageUrl"), null));
            notification.setMetadata(text(body.get("metadata"), null));
            normalize(notification);
            notifications.add(notification);
        }
        notificationRepository.saveAll(notifications);
        return ResponseEntity.ok(Map.of("success", true, "count", notifications.size()));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long id) {
        Optional<Notification> opt = notificationRepository.findById(id);
        if (opt.isPresent()) {
            Notification n = opt.get();
            n.setRead(true);
            notificationRepository.save(n);
            return ResponseEntity.ok(Map.of("success", true));
        }
        return ResponseEntity.notFound().build();
    }
    
    @PutMapping("/user/{userId}/read-all")
    public ResponseEntity<?> markAllAsRead(@PathVariable Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().filter(n -> !n.isRead()).toList();
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
        return ResponseEntity.ok(Map.of("success", true));
    }

    private void normalize(Notification notification) {
        if (notification.getType() == null || notification.getType().isBlank()) {
            notification.setType("SYSTEM");
        } else {
            notification.setType(notification.getType().trim().toUpperCase());
        }
        if (notification.getTitle() == null || notification.getTitle().isBlank()) {
            notification.setTitle("Thong bao moi tu SportZone");
        }
        if (notification.getMessage() == null) {
            notification.setMessage("");
        }
        if ((notification.getActionText() == null || notification.getActionText().isBlank())
                && notification.getLinkUrl() != null && !notification.getLinkUrl().isBlank()) {
            notification.setActionText("Xem chi tiet");
        }
    }

    private String text(Object value, String fallback) {
        if (value == null) {
            return fallback;
        }
        String text = String.valueOf(value).trim();
        return text.isBlank() ? fallback : text;
    }
}
