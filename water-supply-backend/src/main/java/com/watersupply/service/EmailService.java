package com.watersupply.service;

import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StreamUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @PostConstruct
    public void logMailUsernameAtStartup() {
        if (fromEmail == null || fromEmail.trim().isEmpty() || fromEmail.contains("your-email")) {
            logger.warn("=================================================");
            logger.warn("WARNING: spring.mail.username is not configured or using default placeholder: {}", fromEmail);
            logger.warn("=================================================");
        } else {
            logger.info("=================================================");
            logger.info("EmailService initialized with configured SMTP user: {}", maskEmail(fromEmail));
            logger.info("=================================================");
        }
    }

    private String maskEmail(String email) {
        if (email == null) return "null";
        int atIndex = email.indexOf('@');
        if (atIndex <= 1) {
            return "***" + email;
        }
        String username = email.substring(0, atIndex);
        String domain = email.substring(atIndex);
        if (username.length() <= 3) {
            return username.charAt(0) + "***" + domain;
        }
        return username.substring(0, 2) + "***" + username.substring(username.length() - 2) + domain;
    }

    public void sendOtpEmail(String toEmail, String username, String otpCode) {
        if (toEmail == null || toEmail.trim().isEmpty()) {
            logger.error("Cannot send OTP email: Recipient email address is null or empty!");
            throw new IllegalArgumentException("Recipient email address cannot be null or empty");
        }

        String htmlContent = loadTemplate(username, otpCode);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject("Email Verification OTP Code - Smart Water Supply Management");
            helper.setText(htmlContent, true);

            logger.info("Sending email: from={} to='{}' subject='{}'", fromEmail, toEmail, helper.getMimeMessage().getSubject());
            mailSender.send(message);
            logger.info("Successfully sent OTP email to: {}", toEmail);

        } catch (Exception e) {
            logger.error("Failed to send OTP email to: " + toEmail, e);
            throw new RuntimeException("SMTP send failed: " + e.getMessage(), e);
        }
    }

    private String loadTemplate(String username, String otpCode) {
        try {
            ClassPathResource resource = new ClassPathResource("templates/email-otp-template.html");
            byte[] data = StreamUtils.copyToByteArray(resource.getInputStream());
            String html = new String(data, StandardCharsets.UTF_8);
            return html.replace("[USERNAME]", username).replace("[OTP]", otpCode);
        } catch (IOException e) {
            logger.warn("Could not load email template from resources. Using default plain HTML fallback.");
            return "<html><body><h2>Verify Your Email</h2>" +
                   "<p>Hello " + username + ",</p>" +
                   "<p>Your OTP code is: <strong>" + otpCode + "</strong></p>" +
                   "<p>It will expire in 10 minutes.</p></body></html>";
        }
    }
}
