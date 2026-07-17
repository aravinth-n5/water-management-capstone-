package com.watersupply.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.watersupply.entity.Consumer;
import com.watersupply.entity.User;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.repository.BillRepository;
import com.watersupply.repository.UsageReadingRepository;
import com.watersupply.repository.ComplaintRepository;
import com.watersupply.service.ConsumerService;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/consumers")
@CrossOrigin(origins = "http://localhost:3000")
public class ConsumerController {

    private final ConsumerRepository repository;
    private final UserRepository userRepository;
    private final ConsumerService consumerService;
    private final BillRepository billRepository;
    private final UsageReadingRepository usageReadingRepository;
    private final ComplaintRepository complaintRepository;

    public ConsumerController(ConsumerRepository repository,
                              UserRepository userRepository,
                              ConsumerService consumerService,
                              BillRepository billRepository,
                              UsageReadingRepository usageReadingRepository,
                              ComplaintRepository complaintRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.consumerService = consumerService;
        this.billRepository = billRepository;
        this.usageReadingRepository = usageReadingRepository;
        this.complaintRepository = complaintRepository;
    }

    @PostMapping
    public Consumer addConsumer(@RequestBody Consumer consumer) {
        return repository.save(consumer);
    }

    @PostMapping("/complete-profile")
    public ResponseEntity<?> completeProfile(@jakarta.validation.Valid @RequestBody com.watersupply.dto.CompleteProfileRequest request, org.springframework.validation.BindingResult bindingResult) {
        if (bindingResult.hasErrors()) {
            return ResponseEntity.badRequest().body(bindingResult.getFieldError().getDefaultMessage());
        }

        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        try {
            com.watersupply.dto.AuthResponse response = consumerService.completeProfile(request, username);
            return ResponseEntity.ok(response);
        } catch (ResponseStatusException ex) {
            return ResponseEntity.status(ex.getStatusCode()).body(ex.getReason());
        }
    }

    @GetMapping("/me")
    public Consumer getMyDetails() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) return null;
        return repository.findByUserId(user.getId()).orElse(null);
    }

    @GetMapping
    public List<Consumer> getConsumers() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public Consumer getConsumer(@PathVariable Long id) {
        return repository.findById(id).orElse(null);
    }

    @PutMapping("/{id}")
    public Consumer updateConsumer(@PathVariable Long id, @RequestBody Consumer consumer) {
        consumer.setId(id);
        return repository.save(consumer);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void deleteConsumer(@PathVariable Long id) {
        billRepository.deleteByConsumerId(id);
        usageReadingRepository.deleteByConsumerId(id);
        complaintRepository.deleteByConsumerId(id);
        repository.deleteById(id);
    }
}
