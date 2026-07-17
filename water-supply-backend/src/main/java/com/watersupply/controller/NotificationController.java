package com.watersupply.controller;

import com.watersupply.entity.Notification;
import com.watersupply.entity.User;
import com.watersupply.repository.NotificationRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:3000")
public class NotificationController {

    private final NotificationService notificationService;
    private final NotificationRepository dbNotificationRepository;
    private final UserRepository userRepository;

    public NotificationController(NotificationService notificationService,
                                  NotificationRepository dbNotificationRepository,
                                  UserRepository userRepository) {
        this.notificationService = notificationService;
        this.dbNotificationRepository = dbNotificationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping(value = "/subscribe", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe() {
        return notificationService.subscribe();
    }

    @GetMapping
    public List<Notification> getNotifications() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if ("ROLE_USER".equals(user.getRole())) {
            return dbNotificationRepository.findNotificationsForUser(user.getId());
        }

        // Admins don't have user specific target zones or restrictions, return all or empty list
        return dbNotificationRepository.findAll();
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Long> getUnreadCount() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if ("ROLE_USER".equals(user.getRole())) {
            long count = dbNotificationRepository.countUnreadNotificationsForUser(user.getId());
            return ResponseEntity.ok(count);
        }

        return ResponseEntity.ok(0L);
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public ResponseEntity<?> markAsRead(@PathVariable Long id) {
        Notification notification = dbNotificationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));

        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if ("ROLE_USER".equals(user.getRole())) {
            if (notification.getUserId() != null && !notification.getUserId().equals(user.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to notification");
            }
        }

        notification.setRead(true);
        dbNotificationRepository.save(notification);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/read-all")
    @Transactional
    public ResponseEntity<?> markAllAsRead() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if ("ROLE_USER".equals(user.getRole())) {
            dbNotificationRepository.markAllAsReadForUser(user.getId());
        }

        return ResponseEntity.ok().build();
    }
}
