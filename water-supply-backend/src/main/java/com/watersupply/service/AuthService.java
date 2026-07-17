package com.watersupply.service;

import com.watersupply.dto.AuthRequest;
import com.watersupply.dto.AuthResponse;
import com.watersupply.dto.RegisterRequest;
import com.watersupply.dto.OtpVerificationRequest;
import com.watersupply.dto.OtpResendRequest;
import com.watersupply.entity.User;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ConsumerRepository consumerRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final OtpService otpService;

    public AuthService(UserRepository userRepository,
                       ConsumerRepository consumerRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtUtil jwtUtil,
                       OtpService otpService) {
        this.userRepository = userRepository;
        this.consumerRepository = consumerRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.otpService = otpService;
    }

    public void register(RegisterRequest request) {
        if (request.getUsername() == null || request.getPassword() == null || request.getRole() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "username, password and role are required");
        }

        if (!request.getRole().equalsIgnoreCase("ADMIN") && !request.getRole().equalsIgnoreCase("USER")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "role must be ADMIN or USER");
        }

        // Simulating the password validation inside service to allow direct unit testing
        String passwordRegex = "^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>\\/?]).{8,}$";
        if (!request.getPassword().matches(passwordRegex)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password does not meet complexity requirements");
        }

        if (userRepository.findByUsername(request.getUsername()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "username already exists");
        }

        User user = new User();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("ROLE_" + request.getRole().toUpperCase());
        user.setStatus("UNVERIFIED");

        User savedUser = userRepository.save(user);

        try {
            otpService.generateAndSendOtp(savedUser);
        } catch (Exception e) {
            userRepository.delete(savedUser);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to send email verification OTP: " + e.getMessage());
        }
    }

    public AuthResponse verifyOtp(OtpVerificationRequest request) {
        otpService.verifyOtp(request.getUsername(), request.getOtpCode());

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        boolean hasProfile = false;
        if (user.getRole().equals("ROLE_ADMIN")) {
            hasProfile = true;
        }
        
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole(), hasProfile);
        return new AuthResponse(token, user.getUsername(), user.getRole(), hasProfile);
    }

    public void resendOtp(OtpResendRequest request) {
        otpService.resendOtp(request.getUsername());
    }

    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByUsername(request.getUsername()).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        if (!"VERIFIED".equalsIgnoreCase(user.getStatus())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email not verified");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getUsername(),
                            request.getPassword()
                    )
            );
        } catch (BadCredentialsException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        boolean hasProfile = false;
        if (user.getRole().equals("ROLE_ADMIN")) {
            hasProfile = true;
        } else {
            hasProfile = consumerRepository.findByUserId(user.getId()).isPresent();
        }

        String token = jwtUtil.generateToken(request.getUsername(), user.getRole(), hasProfile);
        return new AuthResponse(token, user.getUsername(), user.getRole(), hasProfile);
    }

    public Map<String, Object> getMe(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        boolean hasProfile = false;
        if (user.getRole().equals("ROLE_ADMIN")) {
            hasProfile = true;
        } else {
            hasProfile = consumerRepository.findByUserId(user.getId()).isPresent();
        }

        Map<String, Object> response = new HashMap<>();
        response.put("username", user.getUsername());
        response.put("role", user.getRole());
        response.put("status", user.getStatus());
        response.put("hasProfile", hasProfile);

        return response;
    }
}
