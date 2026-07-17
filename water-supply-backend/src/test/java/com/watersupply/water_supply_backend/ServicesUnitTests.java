package com.watersupply.water_supply_backend;

import com.watersupply.dto.*;
import com.watersupply.entity.*;
import com.watersupply.repository.*;
import com.watersupply.security.JwtUtil;
import com.watersupply.service.*;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ServicesUnitTests {

    // --- Mocks ---
    @Mock private UserRepository userRepository;
    @Mock private ConsumerRepository consumerRepository;
    @Mock private EmailVerificationRepository emailVerificationRepository;
    @Mock private BillRepository billRepository;
    @Mock private ZoneRepository zoneRepository;
    @Mock private ComplaintRepository complaintRepository;
    @Mock private MaintenanceRepository maintenanceRepository;
    @Mock private UsageReadingRepository usageReadingRepository;
    @Mock private PredictionRepository predictionRepository;
    @Mock private ChatMessageRepository chatMessageRepository;
    @Mock private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    @Mock private org.springframework.security.authentication.AuthenticationManager authenticationManager;
    @Mock private JwtUtil jwtUtil;
    @Mock private OtpService otpService;
    @Mock private NotificationService notificationService;
    @Mock private JavaMailSender javaMailSender;
    @Mock private LeakageRepository leakageRepository;
    @Mock private NotificationRepository dbNotificationRepository;

    // --- Services under test ---
    private AuthService authService;
    private ConsumerService consumerService;
    private BillingService billingService;
    private PredictionService predictionService;
    private LeakageScannerService leakageScannerService;
    private ChatbotService chatbotService;
    private ComplaintService complaintService;
    private MaintenanceService maintenanceService;
    private EmailService smtpEmailService;

    @BeforeEach
    public void setUp() {
        authService = new AuthService(userRepository, consumerRepository, passwordEncoder, authenticationManager, jwtUtil, otpService);
        consumerService = new ConsumerService(consumerRepository, userRepository, usageReadingRepository, zoneRepository, jwtUtil);
        billingService = new BillingService(billRepository, consumerRepository, notificationService);
        predictionService = new PredictionService(usageReadingRepository, consumerRepository, predictionRepository, zoneRepository);
        leakageScannerService = new LeakageScannerService(leakageRepository, zoneRepository, consumerRepository, notificationService);
        chatbotService = new ChatbotService(zoneRepository, complaintRepository, consumerRepository, chatMessageRepository);
        complaintService = new ComplaintService(complaintRepository, consumerRepository, userRepository, notificationService);
        maintenanceService = new MaintenanceService(maintenanceRepository, notificationService, userRepository, dbNotificationRepository, zoneRepository);
        
        smtpEmailService = new EmailService(javaMailSender);
        org.springframework.test.util.ReflectionTestUtils.setField(smtpEmailService, "fromEmail", "testsender@gmail.com");
    }

    // =========================================================================
    // 1. AUTH SERVICE TESTS
    // =========================================================================

    @Test
    public void testAuthRegister_Success() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("newuser@gmail.com");
        request.setPassword("P@ssword123");
        request.setRole("USER");

        when(userRepository.findByUsername("newuser@gmail.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("encodedPass");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        authService.register(request);

        verify(userRepository, times(1)).save(any(User.class));
        verify(otpService, times(1)).generateAndSendOtp(any(User.class));
    }

    @Test
    public void testAuthRegister_DuplicateUsername() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("existing@gmail.com");
        request.setPassword("P@ssword123");
        request.setRole("USER");

        when(userRepository.findByUsername("existing@gmail.com")).thenReturn(Optional.of(new User()));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> authService.register(request));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("already exists"));
    }

    @Test
    public void testAuthRegister_InvalidPasswordRegex() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("new@gmail.com");
        request.setPassword("weak");
        request.setRole("USER");

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> authService.register(request));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().toLowerCase().contains("complexity"));
    }

    @Test
    public void testAuthVerifyOtp_Success() {
        OtpVerificationRequest request = new OtpVerificationRequest("verify@gmail.com", "123456");
        User user = new User();
        user.setId(5L);
        user.setUsername("verify@gmail.com");
        user.setRole("ROLE_USER");

        when(userRepository.findByUsername("verify@gmail.com")).thenReturn(Optional.of(user));
        when(jwtUtil.generateToken("verify@gmail.com", "ROLE_USER", false)).thenReturn("verifiedToken");

        AuthResponse response = authService.verifyOtp(request);

        assertNotNull(response);
        assertEquals("verifiedToken", response.getToken());
        assertFalse(response.isHasProfile());
        verify(otpService, times(1)).verifyOtp("verify@gmail.com", "123456");
    }

    @Test
    public void testAuthResendOtp_Success() {
        OtpResendRequest request = new OtpResendRequest("verify@gmail.com");
        authService.resendOtp(request);
        verify(otpService, times(1)).resendOtp("verify@gmail.com");
    }

    @Test
    public void testAuthLogin_Success() {
        AuthRequest request = new AuthRequest();
        request.setUsername("test@gmail.com");
        request.setPassword("P@ssword123");

        User user = new User();
        user.setId(1L);
        user.setUsername("test@gmail.com");
        user.setPassword("encodedPass");
        user.setRole("ROLE_USER");
        user.setStatus("VERIFIED");

        when(userRepository.findByUsername("test@gmail.com")).thenReturn(Optional.of(user));
        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.of(new Consumer()));
        when(jwtUtil.generateToken("test@gmail.com", "ROLE_USER", true)).thenReturn("mockToken");

        AuthResponse response = authService.login(request);

        assertNotNull(response);
        assertEquals("mockToken", response.getToken());
        assertTrue(response.isHasProfile());
    }

    @Test
    public void testAuthLogin_UnverifiedEmail() {
        AuthRequest request = new AuthRequest();
        request.setUsername("test@gmail.com");
        request.setPassword("P@ssword123");

        User user = new User();
        user.setUsername("test@gmail.com");
        user.setStatus("UNVERIFIED");

        when(userRepository.findByUsername("test@gmail.com")).thenReturn(Optional.of(user));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> authService.login(request));
        assertEquals(401, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("Email not verified"));
    }

    // =========================================================================
    // 2. CONSUMER SERVICE TESTS
    // =========================================================================

    @Test
    public void testCompleteProfile_Success() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 200.0, "123 Water Lane");
        User user = new User(1L, "user@gmail.com", "pass", "ROLE_USER");
        Zone zone = new Zone(1L, "West Zone", "West location", 80.0, "ACTIVE");

        when(userRepository.findByUsername("user@gmail.com")).thenReturn(Optional.of(user));
        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(zoneRepository.findById(1L)).thenReturn(Optional.of(zone));
        when(consumerRepository.save(any(Consumer.class))).thenAnswer(invocation -> {
            Consumer saved = invocation.getArgument(0);
            saved.setId(99L);
            return saved;
        });
        when(jwtUtil.generateToken("user@gmail.com", "ROLE_USER", true)).thenReturn("newJWTToken");

        AuthResponse response = consumerService.completeProfile(request, "user@gmail.com");

        assertNotNull(response);
        assertEquals("newJWTToken", response.getToken());
        verify(consumerRepository, times(1)).save(any(Consumer.class));
        verify(usageReadingRepository, times(1)).save(any(UsageReading.class));
    }

    @Test
    public void testCompleteProfile_DuplicatePrevention() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 200.0, "123 Water Lane");
        User user = new User(1L, "user@gmail.com", "pass", "ROLE_USER");

        when(userRepository.findByUsername("user@gmail.com")).thenReturn(Optional.of(user));
        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.of(new Consumer()));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> consumerService.completeProfile(request, "user@gmail.com"));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("already completed"));
    }

    @Test
    public void testCompleteProfile_ZoneNotFound() {
        CompleteProfileRequest request = new CompleteProfileRequest(999L, 200.0, "123 Water Lane");
        User user = new User(1L, "user@gmail.com", "pass", "ROLE_USER");

        when(userRepository.findByUsername("user@gmail.com")).thenReturn(Optional.of(user));
        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(zoneRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> consumerService.completeProfile(request, "user@gmail.com"));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("does not exist"));
    }

    @Test
    public void testCompleteProfile_InactiveZoneRejected() {
        CompleteProfileRequest request = new CompleteProfileRequest(1L, 200.0, "123 Water Lane");
        User user = new User(1L, "user@gmail.com", "pass", "ROLE_USER");
        Zone zone = new Zone(1L, "West Zone", "West location", 80.0, "MAINTENANCE");

        when(userRepository.findByUsername("user@gmail.com")).thenReturn(Optional.of(user));
        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(zoneRepository.findById(1L)).thenReturn(Optional.of(zone));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> consumerService.completeProfile(request, "user@gmail.com"));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("Selected zone is inactive"));
    }

    // =========================================================================
    // 3. BILLING SERVICE TESTS
    // =========================================================================

    @Test
    public void testCalculateAmount() {
        assertEquals(5.0, billingService.calculateAmount(100));
        assertEquals(50.0, billingService.calculateAmount(1000));
        assertEquals(75.0, billingService.calculateAmount(1500));
    }

    @Test
    public void testGenerateDueDate() {
        LocalDate start = LocalDate.of(2026, 7, 1);
        LocalDate expected = LocalDate.of(2026, 7, 16);
        assertEquals(expected, billingService.generateDueDate(start));
    }

    @Test
    public void testGenerateBill_Success() {
        Consumer consumer = new Consumer();
        consumer.setId(101L);
        consumer.setBalance(50.0);

        when(consumerRepository.findById(101L)).thenReturn(Optional.of(consumer));
        when(billRepository.save(any(Bill.class))).thenAnswer(invocation -> {
            Bill b = invocation.getArgument(0);
            b.setId(200L);
            return b;
        });

        Bill bill = billingService.generateBill(101L, 300.0); // 300L => 15 rupees

        assertNotNull(bill);
        assertEquals(200L, bill.getId());
        assertEquals(15.0, bill.getAmount());
        assertEquals("UNPAID", bill.getStatus());
        assertEquals(65.0, consumer.getBalance()); // 50.0 + 15.0
        verify(consumerRepository, times(1)).save(consumer);
        verify(billRepository, times(1)).save(any(Bill.class));
    }

    @Test
    public void testGenerateBill_ConsumerNotFound() {
        when(consumerRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> billingService.generateBill(999L, 100.0));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("Consumer not found"));
    }

    @Test
    public void testPayBill_Success() {
        Bill bill = new Bill();
        bill.setId(10L);
        bill.setConsumerId(1L);
        bill.setAmount(50.0);
        bill.setStatus("UNPAID");

        Consumer consumer = new Consumer();
        consumer.setId(1L);
        consumer.setName("John");
        consumer.setBalance(150.0);

        when(billRepository.findById(10L)).thenReturn(Optional.of(bill));
        when(consumerRepository.findById(1L)).thenReturn(Optional.of(consumer));
        
        when(billRepository.save(any(Bill.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(consumerRepository.save(any(Consumer.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Bill paidBill = billingService.payBill(10L);

        assertEquals("PAID", paidBill.getStatus());
        assertEquals(100.0, consumer.getBalance());
        verify(billRepository, times(1)).save(bill);
        verify(consumerRepository, times(1)).save(consumer);
    }

    @Test
    public void testPayBill_AlreadyPaid() {
        Bill bill = new Bill();
        bill.setId(10L);
        bill.setStatus("PAID");

        when(billRepository.findById(10L)).thenReturn(Optional.of(bill));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> billingService.payBill(10L));
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("already paid"));
    }

    // =========================================================================
    // 4. PREDICTION SERVICE TESTS (LWMA)
    // =========================================================================

    @Test
    public void testPredictionService_SyntheticFallback() {
        when(consumerRepository.findByZoneId(1L)).thenReturn(Collections.emptyList());
        when(predictionRepository.save(any(Prediction.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(predictionRepository.findByZoneIdAndPredictionDate(anyLong(), any(LocalDate.class))).thenReturn(Optional.empty());

        List<Prediction> preds = predictionService.generatePredictions(1L);
        assertNotNull(preds);
        assertEquals(7, preds.size());
        assertEquals("STABLE", preds.get(0).getTrend());
    }

    @Test
    public void testPredictionService_LWMAWithData() {
        Consumer consumer = new Consumer(1L, 10L, 1L, "Jane", "123 Street", 100.0, 0.0);
        List<Consumer> consumers = List.of(consumer);
        when(consumerRepository.findByZoneId(1L)).thenReturn(consumers);

        List<UsageReading> readings = new ArrayList<>();
        LocalDateTime base = LocalDateTime.now();
        for (int i = 0; i < 7; i++) {
            double usage = 100.0 + (i * 10.0);
            readings.add(new UsageReading((long)i, 1L, usage, usage, base.minusDays(6 - i)));
        }

        when(usageReadingRepository.findByConsumerIdOrderByReadingDateDesc(1L)).thenReturn(readings);
        when(predictionRepository.save(any(Prediction.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(predictionRepository.findByZoneIdAndPredictionDate(anyLong(), any(LocalDate.class))).thenReturn(Optional.empty());

        List<Prediction> preds = predictionService.generatePredictions(1L);

        assertNotNull(preds);
        assertEquals(7, preds.size());
        assertEquals("INCREASING", preds.get(0).getTrend());
    }

    @Test
    public void testPredictionService_LWMA_CalculationAccuracy() {
        Consumer consumer = new Consumer(1L, 10L, 1L, "Jane", "123 Street", 100.0, 0.0);
        when(consumerRepository.findByZoneId(1L)).thenReturn(List.of(consumer));

        // Create 7 usage readings: 100, 110, 120, 130, 140, 150, 160
        List<UsageReading> readings = new ArrayList<>();
        LocalDateTime base = LocalDateTime.now();
        for (int i = 0; i < 7; i++) {
            double usage = 100.0 + (i * 10.0);
            readings.add(new UsageReading((long)i, 1L, usage, usage, base.minusDays(6 - i)));
        }

        when(usageReadingRepository.findByConsumerIdOrderByReadingDateDesc(1L)).thenReturn(readings);
        when(predictionRepository.save(any(Prediction.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(predictionRepository.findByZoneIdAndPredictionDate(anyLong(), any(LocalDate.class))).thenReturn(Optional.empty());

        List<Prediction> preds = predictionService.generatePredictions(1L);
        assertNotNull(preds);

        // Verification of math:
        // baseline (average) = 910 / 7 = 130.0
        // tomorrow's prediction (first element) = 145.0
        // changePercent = (145.0 - 130.0) / 130.0 * 100 = 11.5%
        Prediction tomorrow = preds.get(0);
        assertEquals(130.0, tomorrow.getAverageBaseline());
        assertEquals(145.0, tomorrow.getPredictedUsage());
        assertEquals(11.5, tomorrow.getChangePercent());
        assertEquals("INCREASING", tomorrow.getTrend());
    }

    @Test
    public void testPredictionService_LWMA_DecayAccuracy() {
        Consumer consumer = new Consumer(1L, 10L, 1L, "Jane", "123 Street", 100.0, 0.0);
        when(consumerRepository.findByZoneId(1L)).thenReturn(List.of(consumer));

        List<UsageReading> readings = new ArrayList<>();
        LocalDateTime base = LocalDateTime.now();
        for (int i = 0; i < 7; i++) {
            double usage = 100.0 + (i * 10.0);
            readings.add(new UsageReading((long)i, 1L, usage, usage, base.minusDays(6 - i)));
        }

        when(usageReadingRepository.findByConsumerIdOrderByReadingDateDesc(1L)).thenReturn(readings);
        when(predictionRepository.save(any(Prediction.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(predictionRepository.findByZoneIdAndPredictionDate(anyLong(), any(LocalDate.class))).thenReturn(Optional.empty());

        List<Prediction> preds = predictionService.generatePredictions(1L);
        assertNotNull(preds);

        // Tomorrow (day 1, i = 1): 145.0 (decay: 0.95^0 = 1.0)
        // Day 2 (i = 2): 130.0 + (145.0 - 130.0) * 0.95 = 144.25
        // Day 3 (i = 3): 130.0 + (145.0 - 130.0) * 0.95^2 = 143.54
        assertEquals(145.0, preds.get(0).getPredictedUsage());
        assertEquals(144.25, preds.get(1).getPredictedUsage());
        assertEquals(143.54, preds.get(2).getPredictedUsage());
    }

    @Test
    public void testPredictionService_LWMA_AnomalyFlagging() {
        Consumer consumer = new Consumer(1L, 10L, 1L, "Jane", "123 Street", 100.0, 0.0);
        when(consumerRepository.findByZoneId(1L)).thenReturn(List.of(consumer));

        List<UsageReading> readings = new ArrayList<>();
        LocalDateTime base = LocalDateTime.now();
        // Set values that trigger a massive increase: 100, 100, 100, 100, 100, 100, 800
        for (int i = 0; i < 6; i++) {
            readings.add(new UsageReading((long)i, 1L, 100.0, 100.0, base.minusDays(6 - i)));
        }
        readings.add(new UsageReading(6L, 1L, 800.0, 800.0, base));

        when(usageReadingRepository.findByConsumerIdOrderByReadingDateDesc(1L)).thenReturn(readings);
        when(predictionRepository.save(any(Prediction.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(predictionRepository.findByZoneIdAndPredictionDate(anyLong(), any(LocalDate.class))).thenReturn(Optional.empty());

        List<Prediction> preds = predictionService.generatePredictions(1L);
        assertNotNull(preds);

        // Verification of anomaly flag:
        // baseline = 1400 / 7 = 200.0. Anomaly multiplier is 1.5x, so > 300.0 is anomaly.
        // tomorrow's prediction should be ~311.9
        // 311.9 > 300.0, so anomaly should be true.
        assertTrue(preds.get(0).getAnomaly());
    }

    // =========================================================================
    // 5. LEAKAGE SCANNER SERVICE TESTS
    // =========================================================================

    @Test
    public void testDetectLeakageForZone_Triggered() {
        assertTrue(leakageScannerService.detectLeakageForZone(50.0, 100.0, 50.0));
    }

    @Test
    public void testDetectLeakageForZone_NoFalsePositive() {
        assertFalse(leakageScannerService.detectLeakageForZone(4.0, 180.0, 50.0));
    }

    @Test
    public void testSeverityAssignment() {
        assertEquals("HIGH", leakageScannerService.assignSeverity(1100.0));
        assertEquals("MEDIUM", leakageScannerService.assignSeverity(600.0));
        assertEquals("LOW", leakageScannerService.assignSeverity(200.0));
    }

    @Test
    public void testScanAndReportLeakages_WithLeakage() {
        Zone zone = new Zone(2L, "East Zone", "East Street", 10.0, "ACTIVE"); // levelDrop is 90%
        Consumer consumer = new Consumer();
        consumer.setId(31L);
        consumer.setZoneId(2L);
        consumer.setCurrentUsage(100.0); // discrepancy = (90/100)*5000 - 100 = 4500 - 100 = 4400L

        when(zoneRepository.findAll()).thenReturn(List.of(zone));
        when(consumerRepository.findByZoneId(2L)).thenReturn(List.of(consumer));
        when(leakageRepository.findAll()).thenReturn(Collections.emptyList());

        int leakages = leakageScannerService.scanAndReportLeakages();

        assertEquals(1, leakages);
        verify(leakageRepository, times(1)).save(any(Leakage.class));
        verify(notificationService, times(1)).broadcast(eq("leakage"), anyString());
    }

    @Test
    public void testScanAndReportLeakages_NoLeakage() {
        Zone zone = new Zone(2L, "East Zone", "East Street", 99.0, "ACTIVE"); // levelDrop is 1%
        Consumer consumer = new Consumer();
        consumer.setId(31L);
        consumer.setZoneId(2L);
        consumer.setCurrentUsage(100.0);

        when(zoneRepository.findAll()).thenReturn(List.of(zone));
        when(consumerRepository.findByZoneId(2L)).thenReturn(List.of(consumer));

        int leakages = leakageScannerService.scanAndReportLeakages();

        assertEquals(0, leakages);
        verify(leakageRepository, never()).save(any(Leakage.class));
    }

    @Test
    public void testScanAndReportLeakages_ZoneInactive() {
        Zone zone = new Zone(2L, "East Zone", "East Street", 10.0, "INACTIVE");

        when(zoneRepository.findAll()).thenReturn(List.of(zone));

        int leakages = leakageScannerService.scanAndReportLeakages();

        assertEquals(0, leakages);
        verify(consumerRepository, never()).findByZoneId(anyLong());
        verify(leakageRepository, never()).save(any(Leakage.class));
    }

    // =========================================================================
    // 6. AQUABOT Intent Dispatch (ChatbotService)
    // =========================================================================

    @Test
    public void testChatbotService_IntentsDispatch() {
        String greetingRes = chatbotService.processMessage("Hello there", 1L);
        assertTrue(greetingRes.contains("AquaBot"));

        String timingRes = chatbotService.processMessage("what is the water timing", 1L);
        assertTrue(timingRes.contains("Water Supply Schedule"));
    }

    @Test
    public void testChatbotService_ZoneStatus_Intent() {
        Zone zone1 = new Zone(1L, "West Zone", "West location", 80.0, "ACTIVE");
        Zone zone2 = new Zone(2L, "East Zone", "East location", 40.0, "MAINTENANCE");

        when(zoneRepository.findAll()).thenReturn(List.of(zone1, zone2));

        String res = chatbotService.processMessage("check zone status", 1L);

        assertTrue(res.contains("West Zone"));
        assertTrue(res.contains("East Zone"));
        assertTrue(res.contains("Level: 80.0%"));
        assertTrue(res.contains("Level: 40.0%"));
    }

    @Test
    public void testChatbotService_MyComplaint_Intent() {
        Consumer consumer = new Consumer();
        consumer.setId(44L);
        Complaint complaint = new Complaint();
        complaint.setId(10L);
        complaint.setTitle("Leaking pipe");
        complaint.setStatus("IN_PROGRESS");

        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.of(consumer));
        when(complaintRepository.findByConsumerId(44L)).thenReturn(List.of(complaint));

        String res = chatbotService.processMessage("my complaint status", 1L);

        assertTrue(res.contains("Leaking pipe"));
        assertTrue(res.contains("IN_PROGRESS"));
    }

    @Test
    public void testChatbotService_Bill_Intent() {
        String res = chatbotService.processMessage("view my bill amount", 1L);
        assertTrue(res.contains("₹5 per 100 Liters"));
        assertTrue(res.contains("1st of every month"));
    }

    @Test
    public void testChatbotService_Fallback() {
        String res = chatbotService.processMessage("unmatched query", 1L);
        assertTrue(res.contains("I'm not sure I understood that"));
    }

    // =========================================================================
    // 7. CRUD & STATUS TRANSITIONS (COMPLAINT & MAINTENANCE)
    // =========================================================================

    @Test
    public void testComplaintCRUD_Success() {
        User user = new User(1L, "consumer@gmail.com", "pass", "ROLE_USER");
        Consumer consumer = new Consumer();
        consumer.setId(12L);

        Complaint complaint = new Complaint();
        complaint.setTitle("No water supply");

        when(userRepository.findByUsername("consumer@gmail.com")).thenReturn(Optional.of(user));
        when(consumerRepository.findByUserId(1L)).thenReturn(Optional.of(consumer));
        when(complaintRepository.save(any(Complaint.class))).thenAnswer(invocation -> {
            Complaint c = invocation.getArgument(0);
            c.setId(5L);
            return c;
        });

        Complaint created = complaintService.createComplaint(complaint, "consumer@gmail.com");

        assertNotNull(created);
        assertEquals(5L, created.getId());
        assertEquals("SUBMITTED", created.getStatus());
        assertEquals(12L, created.getConsumerId());
        verify(complaintRepository, times(1)).save(complaint);
    }

    @Test
    public void testComplaintStatusTransition_Valid() {
        Complaint complaint = new Complaint();
        complaint.setId(10L);
        complaint.setTitle("Leak problem");
        complaint.setStatus("SUBMITTED");

        when(complaintRepository.findById(10L)).thenReturn(Optional.of(complaint));
        when(complaintRepository.save(any(Complaint.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Complaint updated = complaintService.updateComplaintStatus(10L, "IN_PROGRESS");

        assertEquals("IN_PROGRESS", updated.getStatus());
        verify(complaintRepository, times(1)).save(complaint);
    }

    @Test
    public void testComplaintStatusTransition_Invalid() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            complaintService.updateComplaintStatus(1L, "INVALID_STATE");
        });
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("Invalid status transition"));
    }

    @Test
    public void testMaintenanceCRUD_Success() {
        Maintenance maintenance = new Maintenance();
        maintenance.setZoneId(1L);
        maintenance.setDescription("Cleaning filter");

        when(maintenanceRepository.save(any(Maintenance.class))).thenAnswer(invocation -> {
            Maintenance m = invocation.getArgument(0);
            m.setId(15L);
            return m;
        });

        Maintenance created = maintenanceService.createMaintenance(maintenance);

        assertNotNull(created);
        assertEquals(15L, created.getId());
        assertEquals("SCHEDULED", created.getStatus());
        verify(maintenanceRepository, times(1)).save(maintenance);
    }

    @Test
    public void testMaintenanceStatusTransition_Valid() {
        Maintenance maintenance = new Maintenance();
        maintenance.setId(22L);
        maintenance.setStatus("SCHEDULED");

        when(maintenanceRepository.findById(22L)).thenReturn(Optional.of(maintenance));
        when(maintenanceRepository.save(any(Maintenance.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Maintenance update = new Maintenance();
        update.setStatus("COMPLETED");

        Maintenance result = maintenanceService.updateMaintenance(22L, update);

        assertEquals("COMPLETED", result.getStatus());
        verify(maintenanceRepository, times(1)).save(maintenance);
    }

    @Test
    public void testMaintenanceStatusTransition_Invalid() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            Maintenance maintenance = new Maintenance();
            maintenance.setStatus("INVALID_STATUS");
            maintenanceService.createMaintenance(maintenance);
        });
        assertEquals(400, ex.getStatusCode().value());
    }

    // =========================================================================
    // 8. SMTP JavaMailSender Invocation & No Console Print Validation
    // =========================================================================

    @Test
    public void testEmailService_JavaMailSenderInvoked_NoConsolePrint() {
        MimeMessage mockMimeMessage = mock(MimeMessage.class);
        when(javaMailSender.createMimeMessage()).thenReturn(mockMimeMessage);

        // Redirect console output to check that the OTP "849204" is NOT printed to the console
        ByteArrayOutputStream outContent = new ByteArrayOutputStream();
        PrintStream originalOut = System.out;
        PrintStream originalErr = System.err;
        System.setOut(new PrintStream(outContent));
        System.setErr(new PrintStream(outContent));

        try {
            smtpEmailService.sendOtpEmail("recipient@gmail.com", "john_doe", "849204");
        } finally {
            System.setOut(originalOut);
            System.setErr(originalErr);
        }

        // Verify the send method is actually invoked on JavaMailSender with the mockMimeMessage
        verify(javaMailSender, times(1)).send(mockMimeMessage);

        // Verify the console output does NOT contain the mock OTP code or sensitive template content 
        // to confirm console printing is not acting as the delivery mechanism.
        String consoleContents = outContent.toString();
        assertFalse(consoleContents.contains("849204"), "OTP code should not be printed to log/console output by EmailService!");
    }
}
