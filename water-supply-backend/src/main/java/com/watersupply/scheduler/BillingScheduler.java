package com.watersupply.scheduler;

import com.watersupply.entity.Consumer;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.service.BillingService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class BillingScheduler {

    private final ConsumerRepository consumerRepository;
    private final BillingService billingService;

    public BillingScheduler(ConsumerRepository consumerRepository, BillingService billingService) {
        this.consumerRepository = consumerRepository;
        this.billingService = billingService;
    }

    // Runs at midnight on the 1st of every month
    @Scheduled(cron = "0 0 0 1 * ?")
    @Transactional
    public void generateMonthlyBills() {
        List<Consumer> consumers = consumerRepository.findAll();
        for (Consumer consumer : consumers) {
            Double usage = consumer.getCurrentUsage();
            if (usage != null && usage > 0) {
                billingService.generateBill(consumer.getId(), usage);
                // Reset usage for the new billing cycle
                consumer.setCurrentUsage(0.0);
                consumerRepository.save(consumer);
            }
        }
    }
}
