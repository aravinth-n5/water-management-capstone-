package com.watersupply.service;

import com.watersupply.entity.Bill;
import com.watersupply.entity.Consumer;
import com.watersupply.entity.Zone;
import com.watersupply.repository.BillRepository;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.ZoneRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class BillReceiptService {

    private final BillRepository billRepository;
    private final ConsumerRepository consumerRepository;
    private final ZoneRepository zoneRepository;

    public BillReceiptService(BillRepository billRepository,
                              ConsumerRepository consumerRepository,
                              ZoneRepository zoneRepository) {
        this.billRepository = billRepository;
        this.consumerRepository = consumerRepository;
        this.zoneRepository = zoneRepository;
    }

    public byte[] generateReceiptPdf(Long billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));

        if (!"PAID".equalsIgnoreCase(bill.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bill is not paid yet. Receipts can only be generated for paid bills.");
        }

        Consumer consumer = consumerRepository.findById(bill.getConsumerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Consumer associated with bill not found"));

        String zoneName = "Unknown Zone";
        if (consumer.getZoneId() != null) {
            zoneName = zoneRepository.findById(consumer.getZoneId())
                    .map(Zone::getName)
                    .orElse("Unknown Zone");
        }

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            try (PDPageContentStream contentStream = new PDPageContentStream(document, page)) {
                // Header Banner
                contentStream.setNonStrokingColor(new Color(26, 54, 93)); // Navy Blue
                contentStream.addRect(0, 742, 595, 100);
                contentStream.fill();

                // Title
                drawText(contentStream, "Smart Water Supply Management System", 50, 792, PDType1Font.HELVETICA_BOLD, 18, Color.WHITE);
                drawText(contentStream, "Official Payment Receipt / Invoice", 50, 762, PDType1Font.HELVETICA, 12, Color.WHITE);

                float y = 700;

                // Separator Line
                contentStream.setStrokingColor(new Color(226, 232, 240));
                contentStream.setLineWidth(1f);
                contentStream.moveTo(50, y);
                contentStream.lineTo(545, y);
                contentStream.stroke();
                y -= 25;

                // Receipt Info Columns
                drawText(contentStream, "Receipt ID: RCP-" + bill.getId(), 50, y, PDType1Font.HELVETICA_BOLD, 11, new Color(45, 55, 72));
                
                String ref = bill.getTransactionRef() != null ? bill.getTransactionRef() : "N/A";
                drawText(contentStream, "Transaction Ref: " + ref, 280, y, PDType1Font.HELVETICA, 10, new Color(74, 85, 104));
                y -= 20;

                DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
                String paidAtStr = bill.getPaidAt() != null ? bill.getPaidAt().format(formatter) : LocalDateTime.now().format(formatter);

                drawText(contentStream, "Payment Date & Time: " + paidAtStr, 50, y, PDType1Font.HELVETICA, 10, new Color(74, 85, 104));
                drawText(contentStream, "Payment Status: " + bill.getStatus(), 280, y, PDType1Font.HELVETICA_BOLD, 11, new Color(34, 197, 94));
                y -= 30;

                // Customer Details Header
                drawText(contentStream, "CUSTOMER DETAILS", 50, y, PDType1Font.HELVETICA_BOLD, 11, new Color(26, 54, 93));
                y -= 5;
                contentStream.moveTo(50, y);
                contentStream.lineTo(545, y);
                contentStream.stroke();
                y -= 20;

                drawText(contentStream, "Customer Name: " + consumer.getName(), 50, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                drawText(contentStream, "Water Zone: " + zoneName, 280, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                y -= 20;

                String addressStr = consumer.getAddress() != null ? consumer.getAddress() : "N/A";
                drawText(contentStream, "Address: " + addressStr, 50, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                
                String billingPeriod = "Billing Period: " + bill.getBillingDate() + " to " + bill.getDueDate();
                drawText(contentStream, billingPeriod, 280, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                y -= 40;

                // Billing Breakdown Header
                drawText(contentStream, "BILLING BREAKDOWN", 50, y, PDType1Font.HELVETICA_BOLD, 11, new Color(26, 54, 93));
                y -= 5;
                contentStream.moveTo(50, y);
                contentStream.lineTo(545, y);
                contentStream.stroke();
                y -= 25;

                // Table Header Bar background
                contentStream.setNonStrokingColor(new Color(247, 250, 252));
                contentStream.addRect(50, y - 5, 495, 20);
                contentStream.fill();

                drawText(contentStream, "Description", 60, y, PDType1Font.HELVETICA_BOLD, 10, new Color(74, 85, 104));
                drawText(contentStream, "Rate / Liters", 230, y, PDType1Font.HELVETICA_BOLD, 10, new Color(74, 85, 104));
                drawText(contentStream, "Water Usage", 380, y, PDType1Font.HELVETICA_BOLD, 10, new Color(74, 85, 104));
                drawText(contentStream, "Amount", 480, y, PDType1Font.HELVETICA_BOLD, 10, new Color(74, 85, 104));
                y -= 25;

                // Row Details
                double usage = bill.getUsageLiters() != null ? bill.getUsageLiters() : (bill.getAmount() / 5.0) * 100.0;
                drawText(contentStream, "Water Supply Charge", 60, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                drawText(contentStream, "Rs 5 / 100 L", 230, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                drawText(contentStream, String.format("%.1f L", usage), 380, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                drawText(contentStream, String.format("Rs %.2f", bill.getAmount()), 480, y, PDType1Font.HELVETICA, 10, new Color(45, 55, 72));
                y -= 15;

                contentStream.moveTo(50, y);
                contentStream.lineTo(545, y);
                contentStream.stroke();
                y -= 25;

                // Total
                drawText(contentStream, "Total Paid Amount:", 330, y, PDType1Font.HELVETICA_BOLD, 11, new Color(26, 54, 93));
                drawText(contentStream, String.format("Rs %.2f", bill.getAmount()), 480, y, PDType1Font.HELVETICA_BOLD, 11, new Color(26, 54, 93));
                y -= 100;

                // Footer
                contentStream.moveTo(50, y);
                contentStream.lineTo(545, y);
                contentStream.stroke();
                y -= 15;

                drawText(contentStream, "This is a computer-system generated receipt. No signature is required.", 120, y, PDType1Font.HELVETICA_OBLIQUE, 9, new Color(113, 128, 150));
                y -= 15;
                drawText(contentStream, "Thank you for practicing water security and paying your bills promptly.", 130, y, PDType1Font.HELVETICA, 9, new Color(113, 128, 150));
            }

            document.save(out);
            return out.toByteArray();

        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Error generating receipt PDF", e);
        }
    }

    private void drawText(PDPageContentStream contentStream, String text, float x, float y, PDFont font, float fontSize, Color color) throws IOException {
        contentStream.beginText();
        contentStream.setNonStrokingColor(color);
        contentStream.setFont(font, fontSize);
        contentStream.newLineAtOffset(x, y);
        contentStream.showText(text != null ? text : "");
        contentStream.endText();
    }
}
