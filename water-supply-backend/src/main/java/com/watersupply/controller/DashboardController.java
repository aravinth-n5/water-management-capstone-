package com.watersupply.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.watersupply.dto.DashboardStats;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.LeakageRepository;
import com.watersupply.repository.MaintenanceRepository;
import com.watersupply.repository.ZoneRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.repository.BillRepository;
import com.watersupply.entity.Bill;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "http://localhost:3000")
public class DashboardController {

    @Autowired
    private ZoneRepository zoneRepository;

    @Autowired
    private LeakageRepository leakageRepository;

    @Autowired
    private ConsumerRepository consumerRepository;

    @Autowired
    private MaintenanceRepository maintenanceRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BillRepository billRepository;

    @GetMapping
    public DashboardStats getStats() {
        DashboardStats stats = new DashboardStats();
        
        // 1. Basic Counts
        stats.setZones((int) zoneRepository.count());
        stats.setLeakages((int) leakageRepository.count());
        stats.setConsumers((int) consumerRepository.count());
        stats.setMaintenance((int) maintenanceRepository.count());

        // Calculate Revenue from PAID bills
        double revenue = billRepository.findAll().stream()
                .filter(b -> "PAID".equals(b.getStatus()))
                .mapToDouble(Bill::getAmount)
                .sum();
        stats.setTotalRevenue(revenue);

        // 2. Zone Water Levels (Bar Chart)
        stats.setZoneWaterLevels(zoneRepository.findAll().stream()
                .map(z -> Map.of("name", (Object) z.getName(), "level", (Object) z.getWaterLevel()))
                .toList());

        // 3. User Role Distribution (Pie Chart)
        long admins = userRepository.findAll().stream().filter(u -> "ROLE_ADMIN".equals(u.getRole())).count();
        long users = userRepository.findAll().stream().filter(u -> "ROLE_USER".equals(u.getRole())).count();
        stats.setUserRoleDistribution(List.of(
                Map.of("name", "Admins", "value", (Object) admins),
                Map.of("name", "Users", "value", (Object) users)
        ));

        // 4. Leakages Trend (Line Chart) - Mocking a 7-day trend based on current leakages for now
        // In a real app, you'd group by date in SQL.
        stats.setLeakagesTrend(List.of(
                Map.of("date", "Mon", "count", 4),
                Map.of("date", "Tue", "count", 7),
                Map.of("date", "Wed", "count", 5),
                Map.of("date", "Thu", "count", 8),
                Map.of("date", "Fri", "count", 3),
                Map.of("date", "Sat", "count", 9),
                Map.of("date", "Sun", "count", 6)
        ));

        return stats;
    }
}
