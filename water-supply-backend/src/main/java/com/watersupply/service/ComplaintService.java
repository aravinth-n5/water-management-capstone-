package com.watersupply.service;

import com.watersupply.entity.Complaint;
import com.watersupply.entity.Consumer;
import com.watersupply.entity.User;
import com.watersupply.repository.ComplaintRepository;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ConsumerRepository consumerRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private static final Set<String> VALID_STATUSES = Set.of("SUBMITTED", "IN_PROGRESS", "RESOLVED");

    public ComplaintService(ComplaintRepository complaintRepository,
                            ConsumerRepository consumerRepository,
                            UserRepository userRepository,
                            NotificationService notificationService) {
        this.complaintRepository = complaintRepository;
        this.consumerRepository = consumerRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    public List<Complaint> getAllComplaints() {
        return complaintRepository.findAll();
    }

    public List<Complaint> getComplaintsForUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized"));
        Consumer consumer = consumerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consumer profile not found"));
        return complaintRepository.findByConsumerId(consumer.getId());
    }

    @Transactional
    public Complaint createComplaint(Complaint complaint, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized"));
        Consumer consumer = consumerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consumer profile not found to link complaint"));

        complaint.setConsumerId(consumer.getId());
        complaint.setStatus("SUBMITTED");
        Complaint saved = complaintRepository.save(complaint);
        
        notificationService.broadcast("complaint", "New complaint raised: " + complaint.getTitle());
        return saved;
    }

    @Transactional
    public Complaint updateComplaintStatus(Long complaintId, String newStatus) {
        String statusUpper = newStatus.toUpperCase();
        if (!VALID_STATUSES.contains(statusUpper)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status transition: " + newStatus);
        }

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Complaint not found"));

        complaint.setStatus(statusUpper);
        Complaint saved = complaintRepository.save(complaint);
        
        notificationService.broadcast("complaint_status", "Complaint status updated to " + statusUpper + " for complaint: " + complaint.getTitle());
        return saved;
    }

    @Transactional
    public void deleteComplaint(Long id) {
        if (!complaintRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Complaint not found");
        }
        complaintRepository.deleteById(id);
    }
}
