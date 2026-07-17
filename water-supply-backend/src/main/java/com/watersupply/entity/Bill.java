package com.watersupply.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Entity
@Table(name = "bills")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long consumerId;
    private Double amount;
    private LocalDate billingDate;
    private LocalDate dueDate;
    private String status; // PAID, UNPAID

    private java.time.LocalDateTime paidAt;
    private String transactionRef;
    private Double usageLiters;

    public Bill(Long id, Long consumerId, Double amount, LocalDate billingDate, LocalDate dueDate, String status) {
        this.id = id;
        this.consumerId = consumerId;
        this.amount = amount;
        this.billingDate = billingDate;
        this.dueDate = dueDate;
        this.status = status;
    }
}
