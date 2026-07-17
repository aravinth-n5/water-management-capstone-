package com.watersupply.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "complaints")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Complaint {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private Long consumerId;
    private String title;
    private String description;
    private String status; // SUBMITTED, IN_PROGRESS, RESOLVED
    private LocalDateTime reportedAt = LocalDateTime.now();
    
    @PrePersist
    protected void onCreate() {
        reportedAt = LocalDateTime.now();
    }
}
