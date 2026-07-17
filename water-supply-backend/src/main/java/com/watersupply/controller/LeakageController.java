package com.watersupply.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.watersupply.entity.Leakage;
import com.watersupply.repository.LeakageRepository;
import com.watersupply.service.LeakageScannerService;
import com.watersupply.service.NotificationService;

@RestController
@RequestMapping("/api/leakages")
@CrossOrigin(origins = "http://localhost:3000")
public class LeakageController {

    private final LeakageRepository repository;
    private final LeakageScannerService leakageScannerService;
    private final NotificationService notificationService;

    public LeakageController(LeakageRepository repository,
                             LeakageScannerService leakageScannerService,
                             NotificationService notificationService) {
        this.repository = repository;
        this.leakageScannerService = leakageScannerService;
        this.notificationService = notificationService;
    }

    @PostMapping("/detect")
    public ResponseEntity<?> detectLeakages() {
        int leakagesFound = leakageScannerService.scanAndReportLeakages();
        return ResponseEntity.ok(Map.of(
            "message", "Leakage detection scan completed successfully",
            "leakagesDetected", leakagesFound
        ));
    }

    @PostMapping
    public Leakage addLeakage(@RequestBody Leakage leakage) {
        if (leakage.getReportedAt() == null) {
            leakage.setReportedAt(java.time.LocalDateTime.now());
        }
        Leakage saved = repository.save(leakage);
        notificationService.broadcast("leakage", "New leakage reported: " + leakage.getDescription());
        return saved;
    }

    @GetMapping
    public List<Leakage> getLeakages() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public Leakage getLeakage(@PathVariable Long id) {
        return repository.findById(id).orElse(null);
    }

    @PutMapping("/{id}")
    public Leakage updateLeakage(@PathVariable Long id, @RequestBody Leakage leakage) {
        leakage.setId(id);
        Leakage saved = repository.save(leakage);
        notificationService.broadcast("leakage_update", "Leakage updated: " + leakage.getDescription() + " Status: " + leakage.getStatus());
        return saved;
    }

    @DeleteMapping("/{id}")
    public void deleteLeakage(@PathVariable Long id) {
        repository.deleteById(id);
    }
}
