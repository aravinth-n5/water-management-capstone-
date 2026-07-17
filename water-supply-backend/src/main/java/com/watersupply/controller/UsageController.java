package com.watersupply.controller;

import com.watersupply.entity.Consumer;
import com.watersupply.entity.UsageReading;
import com.watersupply.entity.Zone;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.UsageReadingRepository;
import com.watersupply.repository.ZoneRepository;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/usage")
@CrossOrigin(origins = "http://localhost:3000")
public class UsageController {

    private final UsageReadingRepository readingRepository;
    private final ConsumerRepository consumerRepository;
    private final ZoneRepository zoneRepository;

    public UsageController(UsageReadingRepository readingRepository,
            ConsumerRepository consumerRepository,
            ZoneRepository zoneRepository) {
        this.readingRepository = readingRepository;
        this.consumerRepository = consumerRepository;
        this.zoneRepository = zoneRepository;
    }

    @GetMapping("/consumer/{consumerId}")
    public List<UsageReading> getReadings(@PathVariable Long consumerId) {
        return readingRepository.findByConsumerIdOrderByReadingDateDesc(consumerId);
    }

    @PostMapping("/record")
    public UsageReading recordUsage(@RequestParam Long consumerId, @RequestParam Double amount) {
        if (consumerId == null)
            throw new IllegalArgumentException("Consumer ID is required");
        Consumer consumer = consumerRepository.findById(consumerId)
                .orElseThrow(() -> new RuntimeException("Consumer not found"));

        double newTotal = consumer.getCurrentUsage() + amount;
        consumer.setCurrentUsage(newTotal);
        consumerRepository.save(consumer);

        // Update tank capacity in the zone when consumers use water
        if (consumer.getZoneId() != null) {
            zoneRepository.findById(consumer.getZoneId()).ifPresent(z -> {
                double capacity = 50000.0; // 50,000 liters reference capacity
                double percentDrop = (amount / capacity) * 100.0;
                double newLevel = Math.max(0.0, z.getWaterLevel() - percentDrop);
                z.setWaterLevel(newLevel);
                zoneRepository.save(z);
            });
        }

        UsageReading reading = new UsageReading();
        reading.setConsumerId(consumerId);
        reading.setAmountAdded(amount);
        reading.setTotalAfter(newTotal);
        reading.setReadingDate(LocalDateTime.now());

        return readingRepository.save(reading);
    }
}
