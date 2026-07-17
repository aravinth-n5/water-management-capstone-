package com.watersupply.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.watersupply.entity.*;
import com.watersupply.repository.*;
import java.time.LocalDate;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner init(UserRepository userRepo, 
                           ZoneRepository zoneRepo, 
                           LeakageRepository leakageRepo, 
                           ConsumerRepository consumerRepo,
                           MaintenanceRepository maintRepo,
                           BillRepository billRepo,
                           PasswordEncoder encoder) {
        return args -> {

            // 1. DEFAULT USERS
            userRepo.findByUsername("admin").ifPresentOrElse(
                admin -> {
                    admin.setPassword(encoder.encode("123"));
                    admin.setRole("ROLE_ADMIN");
                    userRepo.save(admin);
                },
                () -> userRepo.save(new User(null, "admin", encoder.encode("123"), "ROLE_ADMIN"))
            );

            User user = userRepo.findByUsername("user").orElseGet(() -> {
                return userRepo.save(new User(null, "user", encoder.encode("123"), "ROLE_USER"));
            });
            user.setPassword(encoder.encode("123"));
            user.setRole("ROLE_USER");
            user = userRepo.save(user);
            if (consumerRepo.findByUserId(user.getId()).isEmpty()) {
                consumerRepo.save(new Consumer(null, user.getId(), 1L, "Test User", "123 Water Lane", 450.5, 120.0));
            }
            System.out.println("✅ Default users enforced: 123");

            // 2. SAMPLE ZONES
            if (zoneRepo.count() == 0) {
                zoneRepo.save(new Zone(null, "North Zone", "Sector A-12", 85.5, "ACTIVE"));
                zoneRepo.save(new Zone(null, "South Zone", "Industrial Hub", 42.0, "ACTIVE"));
                zoneRepo.save(new Zone(null, "East Zone", "Residential Circle", 68.2, "MAINTENANCE"));
                zoneRepo.save(new Zone(null, "West Zone", "Green Park", 91.0, "ACTIVE"));
            }

            // 3. SAMPLE LEAKAGES
            if (leakageRepo.count() == 0) {
                leakageRepo.save(new Leakage(null, 1L, "MEDIUM", "Minor pipe crack near main valve", "REPORTED", java.time.LocalDateTime.now()));
                leakageRepo.save(new Leakage(null, 2L, "HIGH", "Major burst in main supply line", "FIXING", java.time.LocalDateTime.now()));
            }

            // 4. SAMPLE MAINTENANCE
            if (maintRepo.count() == 0) {
                maintRepo.save(new Maintenance(null, 3L, "PIPELINE", "Routine inspection", LocalDate.now().plusDays(2), "SCHEDULED"));
            }

            // 5. SAMPLE BILLS
            if (billRepo.count() == 0) {
                billRepo.save(new Bill(null, 1L, 150.0, LocalDate.now().minusMonths(1), LocalDate.now().minusDays(5), "PAID"));
                billRepo.save(new Bill(null, 2L, 210.0, LocalDate.now(), LocalDate.now().plusDays(10), "UNPAID"));
            }
        };
    }
}