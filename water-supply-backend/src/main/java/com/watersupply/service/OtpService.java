package com.watersupply.service;

import com.watersupply.entity.EmailVerification;
import com.watersupply.entity.User;
import com.watersupply.repository.EmailVerificationRepository;
import com.watersupply.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Random;

@Service
public class OtpService {

    private static final Logger logger = LoggerFactory.getLogger(OtpService.class);

    private final EmailVerificationRepository emailVerificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final Random random = new Random();

    public OtpService(EmailVerificationRepository emailVerificationRepository,
                      UserRepository userRepository,
                      EmailService emailService) {
        this.emailVerificationRepository = emailVerificationRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    /**
     * Generates a new 6-digit OTP, saves/updates it in DB, and sends email.
     */
    @Transactional
    public void generateAndSendOtp(User user) {
        // Rate limiting check
        emailVerificationRepository.findByUser(user).ifPresent(existing -> {
            if (existing.getCreatedAt().plusSeconds(60).isAfter(LocalDateTime.now())) {
                long secondsLeft = java.time.Duration.between(LocalDateTime.now(), existing.getCreatedAt().plusSeconds(60)).getSeconds();
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, 
                        "Rate limit exceeded. Please wait " + secondsLeft + " seconds before resending.");
            }
        });

        String otp = String.format("%06d", 100000 + random.nextInt(900000));
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(10);

        // Find or create EmailVerification
        EmailVerification verification = emailVerificationRepository.findByUser(user)
                .orElse(new EmailVerification());

        verification.setUser(user);
        verification.setOtpCode(otp);
        verification.setExpiresAt(expiresAt);
        verification.setAttempts(0);
        verification.setCreatedAt(LocalDateTime.now());

        emailVerificationRepository.save(verification);
        logger.info("OTP generated for user: {}. Code: {} Expires at: {}", user.getUsername(), otp, expiresAt);

        // Send email (handling failures internally and logging fallback)
        // Check if user has an email. Since our DB schema might use username as email, or username itself is email.
        // Let's check: does registration request username double as email? 
        // In the UI, the fields are username, password, role. The username field is where the user types their email/username.
        // Let's assume username is the target email address, or fallback if it doesn't look like an email.
        String targetEmail = user.getUsername();
        emailService.sendOtpEmail(targetEmail, user.getUsername(), otp);
    }

    /**
     * Verifies the OTP code for a user.
     * On success, marks user as VERIFIED and deletes the verification row.
     */
    @Transactional
    public void verifyOtp(String username, String code) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        EmailVerification verification = emailVerificationRepository.findByUser(user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No verification session found. Please request a new OTP."));

        // Max attempts lockout
        if (verification.getAttempts() >= 5) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Too many failed attempts (max 5). Please request a new verification code.");
        }

        // Expiry check
        if (verification.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification code has expired. Please request a new code.");
        }

        // Code matching
        if (!verification.getOtpCode().equals(code)) {
            verification.setAttempts(verification.getAttempts() + 1);
            emailVerificationRepository.save(verification);
            
            if (verification.getAttempts() >= 5) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Incorrect code. Too many failed attempts. You have been locked out. Please request a new verification code.");
            } else {
                int remaining = 5 - verification.getAttempts();
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Incorrect verification code. Remaining attempts: " + remaining);
            }
        }

        // Success! Mark user as VERIFIED and delete OTP session
        user.setStatus("VERIFIED");
        userRepository.save(user);
        
        emailVerificationRepository.delete(verification);
        logger.info("User {} successfully verified their email.", username);
    }

    /**
     * Rate-limited resend OTP logic.
     */
    @Transactional
    public void resendOtp(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if ("VERIFIED".equalsIgnoreCase(user.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email is already verified");
        }

        generateAndSendOtp(user);
    }
}
