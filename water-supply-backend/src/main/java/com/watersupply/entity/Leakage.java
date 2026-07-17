package com.watersupply.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "leakages")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Leakage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private Long zoneId;
    private String severity; // LOW, MEDIUM, HIGH
    private String description;
    private String status; // REPORTED, FIXING, RESOLVED
    
    private LocalDateTime reportedAt = LocalDateTime.now();
}
