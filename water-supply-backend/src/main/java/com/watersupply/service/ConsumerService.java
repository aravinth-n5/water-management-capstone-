package com.watersupply.service;

import com.watersupply.dto.AuthResponse;
import com.watersupply.dto.CompleteProfileRequest;
import com.watersupply.entity.Consumer;
import com.watersupply.entity.UsageReading;
import com.watersupply.entity.User;
import com.watersupply.entity.Zone;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.UsageReadingRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.repository.ZoneRepository;
import com.watersupply.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
public class ConsumerService {

    private final ConsumerRepository consumerRepository;
    private final UserRepository userRepository;
    private final UsageReadingRepository usageReadingRepository;
    private final ZoneRepository zoneRepository;
    private final JwtUtil jwtUtil;

    public ConsumerService(ConsumerRepository consumerRepository,
                           UserRepository userRepository,
                           UsageReadingRepository usageReadingRepository,
                           ZoneRepository zoneRepository,
                           JwtUtil jwtUtil) {
        this.consumerRepository = consumerRepository;
        this.userRepository = userRepository;
        this.usageReadingRepository = usageReadingRepository;
        this.zoneRepository = zoneRepository;
        this.jwtUtil = jwtUtil;
    }

    @Transactional
    public AuthResponse completeProfile(CompleteProfileRequest request, String username) {
        if (username == null || username.equals("anonymousUser")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        // 1. Validation: reject if the user already has a consumer profile (prevent duplicate zone assignment)
        if (consumerRepository.findByUserId(user.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile already completed");
        }

        // 2. Validate zone existence and check if active
        Zone zone = zoneRepository.findById(request.getZoneId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected zone does not exist"));

        if (!"ACTIVE".equalsIgnoreCase(zone.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected zone is inactive");
        }

        // 3. Create consumer row
        Consumer consumer = new Consumer();
        consumer.setUserId(user.getId());
        consumer.setZoneId(request.getZoneId());
        consumer.setName(user.getUsername());
        consumer.setAddress(request.getAddress());
        consumer.setCurrentUsage(request.getInitialUsageLiters());
        consumer.setBalance(0.0);

        Consumer savedConsumer = consumerRepository.save(consumer);

        // 4. Create the first usage_readings row
        UsageReading reading = new UsageReading();
        reading.setConsumerId(savedConsumer.getId());
        reading.setAmountAdded(request.getInitialUsageLiters());
        reading.setTotalAfter(request.getInitialUsageLiters());
        reading.setReadingDate(LocalDateTime.now());

        usageReadingRepository.save(reading);

        // 5. Generate new JWT token with hasProfile = true
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole(), true);

        return new AuthResponse(token, user.getUsername(), user.getRole(), true);
    }
}
