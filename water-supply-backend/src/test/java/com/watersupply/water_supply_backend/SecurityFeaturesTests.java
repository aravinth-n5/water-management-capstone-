package com.watersupply.water_supply_backend;

import com.watersupply.dto.RegisterRequest;
import com.watersupply.dto.CompleteProfileRequest;
import com.watersupply.entity.EmailVerification;
import com.watersupply.entity.User;
import com.watersupply.repository.EmailVerificationRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.service.EmailService;
import com.watersupply.service.OtpService;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class SecurityFeaturesTests {

    private Validator validator;

    @Mock
    private EmailVerificationRepository emailVerificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private OtpService otpService;

    @BeforeEach
    public void setUp() {
        ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    // ==========================================
    // FEATURE 1: PASSWORD VALIDATION TESTS
    // ==========================================

    @Test
    public void testPasswordValidation_ValidPassword() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser@gmail.com");
        request.setPassword("P@ssword123");
        request.setRole("USER");

        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        assertTrue(violations.isEmpty(), "Password should be valid: P@ssword123");
    }

    @Test
    public void testPasswordValidation_TooShort() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser@gmail.com");
        request.setPassword("P@ss1!"); // 6 chars
        request.setRole("USER");

        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("Password must be at least 8 characters")));
    }

    @Test
    public void testPasswordValidation_NoNumber() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser@gmail.com");
        request.setPassword("P@ssword!");
        request.setRole("USER");

        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
    }

    @Test
    public void testPasswordValidation_NoSpecialChar() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser@gmail.com");
        request.setPassword("P4ssword123");
        request.setRole("USER");

        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
    }

    @Test
    public void testPasswordValidation_NoUppercase() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser@gmail.com");
        request.setPassword("p@ssword123");
        request.setRole("USER");

        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
    }

    @Test
    public void testPasswordValidation_NoLowercase() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser@gmail.com");
        request.setPassword("P@SSWORD123");
        request.setRole("USER");

        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
    }

    // ==========================================
    // FEATURE 2: OTP LOGIC TESTS (EXPIRY, LOCKOUT)
    // ==========================================

    @Test
    public void testVerifyOtp_ExpiredOtp() {
        User user = new User();
        user.setUsername("test@gmail.com");
        user.setStatus("UNVERIFIED");

        EmailVerification verification = new EmailVerification();
        verification.setUser(user);
        verification.setOtpCode("123456");
        // Expired 5 minutes ago
        verification.setExpiresAt(LocalDateTime.now().minusMinutes(5));
        verification.setAttempts(0);

        when(userRepository.findByUsername("test@gmail.com")).thenReturn(Optional.of(user));
        when(emailVerificationRepository.findByUser(user)).thenReturn(Optional.of(verification));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            otpService.verifyOtp("test@gmail.com", "123456");
        });

        assertEquals(400, exception.getStatusCode().value());
        assertTrue(exception.getReason().contains("expired"), "Expected expired error message");
        assertNotEquals("VERIFIED", user.getStatus(), "User should not be verified");
    }

    @Test
    public void testVerifyOtp_MaxAttemptsLockout() {
        User user = new User();
        user.setUsername("test@gmail.com");
        user.setStatus("UNVERIFIED");

        EmailVerification verification = new EmailVerification();
        verification.setUser(user);
        verification.setOtpCode("123456");
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        // Already made 5 failed attempts
        verification.setAttempts(5);

        when(userRepository.findByUsername("test@gmail.com")).thenReturn(Optional.of(user));
        when(emailVerificationRepository.findByUser(user)).thenReturn(Optional.of(verification));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            otpService.verifyOtp("test@gmail.com", "123456");
        });

        assertEquals(403, exception.getStatusCode().value());
        assertTrue(exception.getReason().contains("too many failed attempts") || exception.getReason().contains("max 5"),
                "Expected lockout error message");
        assertNotEquals("VERIFIED", user.getStatus());
    }

    @Test
    public void testVerifyOtp_IncorrectIncrementsAttempts() {
        User user = new User();
        user.setUsername("test@gmail.com");
        user.setStatus("UNVERIFIED");

        EmailVerification verification = new EmailVerification();
        verification.setUser(user);
        verification.setOtpCode("123456");
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verification.setAttempts(2);

        when(userRepository.findByUsername("test@gmail.com")).thenReturn(Optional.of(user));
        when(emailVerificationRepository.findByUser(user)).thenReturn(Optional.of(verification));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            otpService.verifyOtp("test@gmail.com", "wrongcode");
        });

        assertEquals(400, exception.getStatusCode().value());
        assertEquals(3, verification.getAttempts(), "Attempts should be incremented to 3");
        verify(emailVerificationRepository, times(1)).save(verification);
        assertNotEquals("VERIFIED", user.getStatus());
    }

    @Test
    public void testVerifyOtp_Success() {
        User user = new User();
        user.setUsername("test@gmail.com");
        user.setStatus("UNVERIFIED");

        EmailVerification verification = new EmailVerification();
        verification.setUser(user);
        verification.setOtpCode("123456");
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verification.setAttempts(0);

        when(userRepository.findByUsername("test@gmail.com")).thenReturn(Optional.of(user));
        when(emailVerificationRepository.findByUser(user)).thenReturn(Optional.of(verification));

        assertDoesNotThrow(() -> {
            otpService.verifyOtp("test@gmail.com", "123456");
        });

        assertEquals("VERIFIED", user.getStatus(), "User status should be updated to VERIFIED");
        verify(userRepository, times(1)).save(user);
        verify(emailVerificationRepository, times(1)).delete(verification);
    }

    // ==========================================
    // FEATURE 3: COMPLETE PROFILE VALIDATION TESTS
    // ==========================================

    @Test
    public void testCompleteProfileValidation_Valid() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 150.0, "123 Water St");
        Set<ConstraintViolation<CompleteProfileRequest>> violations = validator.validate(request);
        assertTrue(violations.isEmpty(), "Valid request should produce no violations");
    }

    @Test
    public void testCompleteProfileValidation_MissingAddress() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 150.0, "");
        Set<ConstraintViolation<CompleteProfileRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("Address is required")));
    }

    @Test
    public void testCompleteProfileValidation_NullAddress() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 150.0, null);
        Set<ConstraintViolation<CompleteProfileRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("Address is required")));
    }

    @Test
    public void testCompleteProfileValidation_MissingZone() {
        CompleteProfileRequest request = new CompleteProfileRequest(null, 150.0, "123 Water St");
        Set<ConstraintViolation<CompleteProfileRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("Zone ID is required")));
    }

    @Test
    public void testCompleteProfileValidation_InvalidUsageMin() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 0.0, "123 Water St");
        Set<ConstraintViolation<CompleteProfileRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("Initial water usage must be greater than 0")));
    }

    @Test
    public void testCompleteProfileValidation_InvalidUsageMax() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 10001.0, "123 Water St");
        Set<ConstraintViolation<CompleteProfileRequest>> violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("Initial water usage can be at most 10000 liters")));
    }
}
