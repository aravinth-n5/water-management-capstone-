package com.watersupply.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "predictions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Prediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long zoneId;
    private LocalDate predictionDate;         // The date being predicted for
    private Double predictedUsage;            // Predicted water usage in Liters
    private Double averageBaseline;           // 7-day average used as baseline
    private Boolean anomaly;                  // true if predicted usage is unusually high
    private String trend;                     // "INCREASING", "STABLE", "DECREASING"
    private Double changePercent;             // % change vs baseline
    private LocalDateTime generatedAt;        // When prediction was computed

    @PrePersist
    protected void onCreate() {
        generatedAt = LocalDateTime.now();
    }
}
