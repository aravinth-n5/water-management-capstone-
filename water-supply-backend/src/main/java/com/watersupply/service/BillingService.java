package com.watersupply.service;

import com.watersupply.entity.Bill;
import com.watersupply.entity.Consumer;
import com.watersupply.repository.BillRepository;
import com.watersupply.repository.ConsumerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
public class BillingService {

    private final BillRepository billRepository;
    private final ConsumerRepository consumerRepository;
    private final NotificationService notificationService;

    public BillingService(BillRepository billRepository,
                          ConsumerRepository consumerRepository,
                          NotificationService notificationService) {
        this.billRepository = billRepository;
        this.consumerRepository = consumerRepository;
        this.notificationService = notificationService;
    }

    public double calculateAmount(double liters) {
        return (liters / 100.0) * 5.0;
    }

    public LocalDate generateDueDate(LocalDate billingDate) {
        return billingDate.plusDays(15);
    }

    @Transactional
    public Bill generateBill(Long consumerId, double usageLiters) {
        Consumer consumer = consumerRepository.findById(consumerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consumer not found"));

        double amount = calculateAmount(usageLiters);
        LocalDate today = LocalDate.now();

        Bill bill = new Bill();
        bill.setConsumerId(consumerId);
        bill.setAmount(amount);
        bill.setBillingDate(today);
        bill.setDueDate(generateDueDate(today));
        bill.setStatus("UNPAID");
        bill.setUsageLiters(usageLiters);

        double currentBalance = consumer.getBalance() != null ? consumer.getBalance() : 0.0;
        consumer.setBalance(currentBalance + amount);
        consumerRepository.save(consumer);

        Bill saved = billRepository.save(bill);
        notificationService.broadcast("bill", "New bill generated for Consumer #" + consumerId);
        return saved;
    }

    @Transactional
    public Bill payBill(Long billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));

        if ("PAID".equals(bill.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bill is already paid");
        }

        Consumer consumer = consumerRepository.findById(bill.getConsumerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consumer associated with bill not found"));

        bill.setStatus("PAID");
        bill.setPaidAt(java.time.LocalDateTime.now());
        bill.setTransactionRef(java.util.UUID.randomUUID().toString());
        Bill saved = billRepository.save(bill);

        double currentBalance = consumer.getBalance() != null ? consumer.getBalance() : 0.0;
        consumer.setBalance(Math.max(0.0, currentBalance - bill.getAmount()));
        consumerRepository.save(consumer);

        notificationService.broadcast("bill_payment", "Bill #" + bill.getId() + " paid successfully by client " + consumer.getName());
        return saved;
    }
}
