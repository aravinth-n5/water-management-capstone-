package com.watersupply.controller;

import com.watersupply.entity.Zone;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.MaintenanceRepository;
import com.watersupply.repository.ZoneRepository;
import com.watersupply.service.NotificationService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/zones")
@CrossOrigin(origins = "http://localhost:3000")
public class ZoneController {

    @Autowired
    private ZoneRepository repository;

    @Autowired
    private ConsumerRepository consumerRepository;

    @Autowired
    private MaintenanceRepository maintenanceRepository;

    @Autowired
    private NotificationService notificationService;

    @PostMapping
    public Zone addZone(@RequestBody Zone zone) {
        Zone saved = repository.save(zone);
        notificationService.broadcast("zone", "New zone added: " + zone.getName());
        return saved;
    }

    @GetMapping
    public List<Zone> getZones(@RequestParam(value = "status", required = false) String status) {
        if (status != null && !status.isEmpty()) {
            return repository.findByStatus(status);
        }
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (isAdmin) {
            return repository.findAll();
        } else {
            return repository.findByStatus("ACTIVE");
        }
    }

    @PutMapping("/{id}")
    public Zone updateZone(@PathVariable Long id, @RequestBody Zone zone) {
        zone.setId(id);
        Zone saved = repository.save(zone);
        notificationService.broadcast("zone_update", "Zone updated: " + zone.getName() + " Status: " + zone.getStatus() + " Level: " + zone.getWaterLevel() + "%");
        return saved;
    }

    @DeleteMapping("/{id}")
    public void deleteZone(@PathVariable Long id) {
        if (!consumerRepository.findByZoneId(id).isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot delete zone: Active consumers are assigned to this zone."
            );
        }
        if (!maintenanceRepository.findByZoneId(id).isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot delete zone: Scheduled maintenance exists for this zone."
            );
        }
        repository.deleteById(id);
    }
}