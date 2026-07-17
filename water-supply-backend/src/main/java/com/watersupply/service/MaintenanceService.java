package com.watersupply.service;

import com.watersupply.entity.Maintenance;
import com.watersupply.entity.Notification;
import com.watersupply.entity.NotificationType;
import com.watersupply.entity.User;
import com.watersupply.entity.Zone;
import com.watersupply.repository.MaintenanceRepository;
import com.watersupply.repository.NotificationRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.repository.ZoneRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class MaintenanceService {

    private final MaintenanceRepository maintenanceRepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;
    private final NotificationRepository dbNotificationRepository;
    private final ZoneRepository zoneRepository;

    private static final Set<String> VALID_STATUSES = Set.of("SCHEDULED", "IN_PROGRESS", "COMPLETED");

    public MaintenanceService(MaintenanceRepository maintenanceRepository,
                              NotificationService notificationService,
                              UserRepository userRepository,
                              NotificationRepository dbNotificationRepository,
                              ZoneRepository zoneRepository) {
        this.maintenanceRepository = maintenanceRepository;
        this.notificationService = notificationService;
        this.userRepository = userRepository;
        this.dbNotificationRepository = dbNotificationRepository;
        this.zoneRepository = zoneRepository;
    }

    public List<Maintenance> getAllMaintenance() {
        return maintenanceRepository.findAll();
    }

    public Maintenance getMaintenanceById(Long id) {
        return maintenanceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance record not found"));
    }

    @Transactional
    public Maintenance createMaintenance(Maintenance maintenance) {
        if (maintenance.getStatus() == null) {
            maintenance.setStatus("SCHEDULED");
        } else {
            String statusUpper = maintenance.getStatus().toUpperCase();
            if (!VALID_STATUSES.contains(statusUpper)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status: " + maintenance.getStatus());
            }
            maintenance.setStatus(statusUpper);
        }

        Maintenance saved = maintenanceRepository.save(maintenance);

        // Broadcast to ALL users
        if (saved.getZoneId() != null) {
            String zoneName = zoneRepository.findById(saved.getZoneId())
                    .map(Zone::getName)
                    .orElse("Unknown Zone");

            List<User> users = userRepository.findAll();
            List<Notification> dbNotifications = new ArrayList<>();
            for (User user : users) {
                dbNotifications.add(Notification.builder()
                        .userId(user.getId())
                        .zoneId(saved.getZoneId())
                        .type(NotificationType.MAINTENANCE)
                        .title("Scheduled Maintenance")
                        .message("Scheduled maintenance in Zone " + zoneName + " on " + saved.getScheduledDate() + " — " + saved.getType() + ". Residents in that zone may experience a brief service interruption.")
                        .isRead(false)
                        .build());
            }
            if (!dbNotifications.isEmpty()) {
                dbNotificationRepository.saveAll(dbNotifications);
            }
        }

        notificationService.broadcast("maintenance", "New maintenance scheduled: " + maintenance.getDescription() + " on " + maintenance.getScheduledDate());
        return saved;
    }

    @Transactional
    public Maintenance updateMaintenance(Long id, Maintenance updatedRecord) {
        Maintenance maintenance = maintenanceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance record not found"));

        String oldStatus = maintenance.getStatus();
        String newStatus = updatedRecord.getStatus() != null ? updatedRecord.getStatus().toUpperCase() : null;

        if (newStatus != null) {
            if (!VALID_STATUSES.contains(newStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status transition to: " + updatedRecord.getStatus());
            }
            maintenance.setStatus(newStatus);
        }

        if (updatedRecord.getDescription() != null) {
            maintenance.setDescription(updatedRecord.getDescription());
        }
        if (updatedRecord.getScheduledDate() != null) {
            maintenance.setScheduledDate(updatedRecord.getScheduledDate());
        }
        if (updatedRecord.getZoneId() != null) {
            maintenance.setZoneId(updatedRecord.getZoneId());
        }
        if (updatedRecord.getType() != null) {
            maintenance.setType(updatedRecord.getType());
        }

        Maintenance saved = maintenanceRepository.save(maintenance);

        // Check if status changed and generate notification accordingly
        if (newStatus != null && !newStatus.equals(oldStatus)) {
            if (newStatus.equals("IN_PROGRESS") || newStatus.equals("COMPLETED")) {
                String zoneName = "Unknown Zone";
                if (saved.getZoneId() != null) {
                    zoneName = zoneRepository.findById(saved.getZoneId())
                            .map(Zone::getName)
                            .orElse("Unknown Zone");
                }

                List<User> users = userRepository.findAll();
                List<Notification> dbNotifications = new ArrayList<>();
                String title = newStatus.equals("IN_PROGRESS") ? "Maintenance Started" : "Maintenance Completed";
                String message = newStatus.equals("IN_PROGRESS")
                        ? "Maintenance in Zone " + zoneName + " has started — " + saved.getType() + "."
                        : "Maintenance in Zone " + zoneName + " is complete — " + saved.getType() + ".";

                for (User user : users) {
                    dbNotifications.add(Notification.builder()
                            .userId(user.getId())
                            .zoneId(saved.getZoneId())
                            .type(NotificationType.MAINTENANCE)
                            .title(title)
                            .message(message)
                            .isRead(false)
                            .build());
                }
                if (!dbNotifications.isEmpty()) {
                    dbNotificationRepository.saveAll(dbNotifications);
                }
            }
        }

        notificationService.broadcast("maintenance_update", "Maintenance updated: " + maintenance.getDescription() + " Status: " + maintenance.getStatus());
        return saved;
    }

    @Transactional
    public void deleteMaintenance(Long id) {
        if (!maintenanceRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance record not found");
        }
        maintenanceRepository.deleteById(id);
    }
}


