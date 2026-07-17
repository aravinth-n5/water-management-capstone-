package com.watersupply.controller;

import com.watersupply.entity.Bill;
import com.watersupply.entity.Consumer;
import com.watersupply.entity.User;
import com.watersupply.repository.BillRepository;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.UserRepository;
import com.watersupply.service.BillReceiptService;
import com.watersupply.service.BillingService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/bills")
@CrossOrigin(origins = "http://localhost:3000")
public class BillController {

    private final BillRepository billRepository;
    private final BillingService billingService;
    private final BillReceiptService billReceiptService;
    private final UserRepository userRepository;
    private final ConsumerRepository consumerRepository;

    public BillController(BillRepository billRepository,
                          BillingService billingService,
                          BillReceiptService billReceiptService,
                          UserRepository userRepository,
                          ConsumerRepository consumerRepository) {
        this.billRepository = billRepository;
        this.billingService = billingService;
        this.billReceiptService = billReceiptService;
        this.userRepository = userRepository;
        this.consumerRepository = consumerRepository;
    }

    @GetMapping
    public List<Bill> getAllBills() {
        return billRepository.findAll();
    }

    @GetMapping("/consumer/{consumerId}")
    public List<Bill> getBillsByConsumer(@PathVariable Long consumerId) {
        return billRepository.findByConsumerId(consumerId);
    }

    @PostMapping
    public ResponseEntity<?> createBill(@RequestBody Bill bill) {
        try {
            // Check if amount is specified; if not, default usage to 2000L or similar, otherwise compute from amount/use billingService logic
            // Since original post accepted a full Bill object:
            if (bill.getConsumerId() == null) {
                return ResponseEntity.badRequest().body("Consumer ID is required");
            }
            double amount = bill.getAmount() != null ? bill.getAmount() : 0.0;
            // Using billingService to generate and persist
            // If they POST a bill, we can calculate consumption = amount * 20 or similar, but let's calculate amount directly if they just send user usage,
            // or if they pass amount directly we can generate bill via billingService. Let's check how usage is mapped.
            // Let's support passing the amount or using usage to compute amount. To match the old POST structure:
            double usageForCalculation = (amount / 5.0) * 100.0;
            if (amount == 0.0) {
                usageForCalculation = 2000.0; // Default to 2000L if usage/amount not defined
            }
            Bill generatedBill = billingService.generateBill(bill.getConsumerId(), usageForCalculation);
            return ResponseEntity.ok(generatedBill);
        } catch (ResponseStatusException ex) {
            return ResponseEntity.status(ex.getStatusCode()).body(ex.getReason());
        }
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<?> payBill(@PathVariable Long id) {
        try {
            Bill paidBill = billingService.payBill(id);
            return ResponseEntity.ok(paidBill);
        } catch (ResponseStatusException ex) {
            return ResponseEntity.status(ex.getStatusCode()).body(ex.getReason());
        }
    }

    @GetMapping("/{billId}/download")
    public ResponseEntity<byte[]> downloadReceipt(@PathVariable Long billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));

        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (!"ROLE_ADMIN".equals(user.getRole())) {
            Consumer consumer = consumerRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Consumer profile not found"));
            if (!bill.getConsumerId().equals(consumer.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to download this receipt");
            }
        }

        byte[] pdfBytes = billReceiptService.generateReceiptPdf(billId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "bill-receipt-" + billId + ".pdf");
        headers.setCacheControl("must-revalidate, post-check=0, pre-check=0");

        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }

    @PutMapping("/{id}")
    public Bill updateBill(@PathVariable Long id, @RequestBody Bill bill) {
        bill.setId(id);
        return billRepository.save(bill);
    }

    @DeleteMapping("/{id}")
    public void deleteBill(@PathVariable Long id) {
        billRepository.deleteById(id);
    }
}
