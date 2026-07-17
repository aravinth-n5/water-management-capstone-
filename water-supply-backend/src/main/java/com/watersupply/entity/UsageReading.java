package com.watersupply.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "usage_readings")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UsageReading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long consumerId;
    private Double amountAdded; // in Liters
    private Double totalAfter;
    private LocalDateTime readingDate;
}
