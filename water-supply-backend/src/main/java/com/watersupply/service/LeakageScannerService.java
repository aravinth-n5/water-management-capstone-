package com.watersupply.service;

import com.watersupply.entity.Leakage;
import com.watersupply.entity.Zone;
import com.watersupply.entity.Consumer;
import com.watersupply.repository.LeakageRepository;
import com.watersupply.repository.ZoneRepository;
import com.watersupply.repository.ConsumerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class LeakageScannerService {

    private final LeakageRepository leakageRepository;
    private final ZoneRepository zoneRepository;
    private final ConsumerRepository consumerRepository;
    private final NotificationService notificationService;

    public LeakageScannerService(LeakageRepository leakageRepository,
                                 ZoneRepository zoneRepository,
                                 ConsumerRepository consumerRepository,
                                 NotificationService notificationService) {
        this.leakageRepository = leakageRepository;
        this.zoneRepository = zoneRepository;
        this.consumerRepository = consumerRepository;
        this.notificationService = notificationService;
    }

    public boolean detectLeakageForZone(double levelDropPercent, double totalZoneUsage, double tolerance) {
        double capacity = 5000.0; // Simulated capacity
        double physicalDepletionVolume = (levelDropPercent / 100.0) * capacity;
        return physicalDepletionVolume > (totalZoneUsage + tolerance);
    }

    public String assignSeverity(double discrepancyVolume) {
        if (discrepancyVolume > 1000.0) {
            return "HIGH";
        } else if (discrepancyVolume > 400.0) {
            return "MEDIUM";
        } else {
            return "LOW";
        }
    }

    @Transactional
    public int scanAndReportLeakages() {
        List<Zone> zones = zoneRepository.findAll();
        int leakagesFound = 0;

        for (Zone zone : zones) {
            if (!"ACTIVE".equalsIgnoreCase(zone.getStatus())) {
                continue;
            }

            List<Consumer> consumers = consumerRepository.findByZoneId(zone.getId());
            double totalUsage = consumers.stream()
                    .mapToDouble(c -> c.getCurrentUsage() != null ? c.getCurrentUsage() : 0.0)
                    .sum();

            // Default levelDropPercent simulation: 100% capacity - current waterLevel
            double currentLevel = zone.getWaterLevel() != null ? zone.getWaterLevel() : 100.0;
            double levelDropPercent = 100.0 - currentLevel;

            // Tolerance of 50 Liters
            double tolerance = 50.0;
            if (detectLeakageForZone(levelDropPercent, totalUsage, tolerance)) {
                // Verify if leakage has already been reported for this Zone and is not resolved
                boolean alreadyReported = leakageRepository.findAll().stream()
                        .anyMatch(l -> l.getZoneId().equals(zone.getId()) && !"RESOLVED".equalsIgnoreCase(l.getStatus()));

                if (!alreadyReported) {
                    double physicalDepletion = (levelDropPercent / 100.0) * 5000.0;
                    double discrepancy = physicalDepletion - totalUsage;

                    Leakage leakage = new Leakage();
                    leakage.setZoneId(zone.getId());
                    leakage.setSeverity(assignSeverity(discrepancy));
                    leakage.setDescription("System Detect: Supply depletion detected. Zone level at " + zone.getWaterLevel() + "% with " + totalUsage + "L user consumption.");
                    leakage.setStatus("REPORTED");
                    leakage.setReportedAt(LocalDateTime.now());
                    leakageRepository.save(leakage);

                    notificationService.broadcast("leakage", "ALERT: Potential leakage automatically flagged in " + zone.getName());
                    leakagesFound++;
                }
            }
        }
        return leakagesFound;
    }
}
