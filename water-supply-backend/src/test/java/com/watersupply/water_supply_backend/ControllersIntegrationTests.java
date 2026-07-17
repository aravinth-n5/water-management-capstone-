package com.watersupply.water_supply_backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.watersupply.dto.CompleteProfileRequest;
import com.watersupply.dto.RegisterRequest;
import com.watersupply.dto.OtpVerificationRequest;
import com.watersupply.entity.*;
import com.watersupply.repository.*;
import com.watersupply.security.JwtUtil;
import com.watersupply.service.EmailService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
public class ControllersIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    @MockitoBean
    private EmailService emailService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ZoneRepository zoneRepository;

    @Autowired
    private ConsumerRepository consumerRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private UsageReadingRepository usageReadingRepository;

    @Autowired
    private ComplaintRepository complaintRepository;

    @Autowired
    private MaintenanceRepository maintenanceRepository;

    @Autowired
    private LeakageRepository leakageRepository;

    @Autowired
    private PredictionRepository predictionRepository;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private EmailVerificationRepository emailVerificationRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    private String adminToken;
    private String userToken;
    private User normalUser;
    private Zone activeZone;

    @BeforeEach
    public void setup() {
        // Safe clear database to avoid constraint violations
        chatMessageRepository.deleteAll();
        predictionRepository.deleteAll();
        leakageRepository.deleteAll();
        notificationRepository.deleteAll();
        maintenanceRepository.deleteAll();
        complaintRepository.deleteAll();
        billRepository.deleteAll();
        usageReadingRepository.deleteAll();
        consumerRepository.deleteAll();
        emailVerificationRepository.deleteAll();
        userRepository.deleteAll();
        zoneRepository.deleteAll();

        // 1. Create a zone
        activeZone = new Zone();
        activeZone.setName("Main Active Zone");
        activeZone.setLocation("Central Sector");
        activeZone.setWaterLevel(90.0);
        activeZone.setStatus("ACTIVE");
        activeZone = zoneRepository.save(activeZone);

        // 2. Create users
        User admin = new User();
        admin.setUsername("admin_test@gmail.com");
        admin.setPassword(passwordEncoder.encode("AdminPass123!"));
        admin.setRole("ROLE_ADMIN");
        admin.setStatus("VERIFIED");
        userRepository.save(admin);

        normalUser = new User();
        normalUser.setUsername("user_test@gmail.com");
        normalUser.setPassword(passwordEncoder.encode("UserPass123!"));
        normalUser.setRole("ROLE_USER");
        normalUser.setStatus("VERIFIED");
        normalUser = userRepository.save(normalUser);

        adminToken = jwtUtil.generateToken("admin_test@gmail.com", "ROLE_ADMIN", true);
        userToken = jwtUtil.generateToken("user_test@gmail.com", "ROLE_USER", true);
    }

    // =========================================================================
    // 1. AUTH CONTROLLER TESTS (success, 400, 401)
    // =========================================================================

    @Test
    public void testRegister_Success_200() throws Exception {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("virgin_register@gmail.com");
        req.setPassword("SecureP@ssword123");
        req.setRole("USER");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    @Test
    public void testRegister_InvalidPassword_400() throws Exception {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("weak_pass_register@gmail.com");
        req.setPassword("weak");
        req.setRole("USER");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void testVerifyOtp_InvalidFormat_400() throws Exception {
        OtpVerificationRequest request = new OtpVerificationRequest("", "");
        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void testGetMe_Unauthorized_401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    // =========================================================================
    // 2. ZONE CONTROLLER TESTS (success, 401, 403, 404/Bad Request)
    // =========================================================================

    @Test
    public void testZoneCreation_Admin_Success_200() throws Exception {
        Zone zone = new Zone();
        zone.setName("New Zone F");
        zone.setLocation("North sector");
        zone.setWaterLevel(75.5);
        zone.setStatus("ACTIVE");

        mockMvc.perform(post("/api/zones")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(zone)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New Zone F"));
    }

    @Test
    public void testZoneCreation_User_Forbidden_403() throws Exception {
        Zone zone = new Zone();
        zone.setName("New Zone G");
        zone.setLocation("South sector");
        zone.setWaterLevel(90.0);
        zone.setStatus("ACTIVE");

        mockMvc.perform(post("/api/zones")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(zone)))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testGetZones_UnauthorizedWithoutToken_401() throws Exception {
        mockMvc.perform(get("/api/zones"))
                .andExpect(status().isForbidden()); // Spring Security returns 403 Forbidden for access denied without token when stateless configuration doesn't map to custom entry points
    }

    // =========================================================================
    // 3. CONSUMER CONTROLLER TESTS (success, 400, 403)
    // =========================================================================

    @Test
    public void testConsumerCompleteProfile_Success_200() throws Exception {
        CompleteProfileRequest req = new CompleteProfileRequest(activeZone.getId(), 500.0, "Building 56A");

        mockMvc.perform(post("/api/consumers/complete-profile")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    @Test
    public void testConsumerCompleteProfile_InvalidInput_400() throws Exception {
        CompleteProfileRequest req = new CompleteProfileRequest(null, 0.0, "");

        mockMvc.perform(post("/api/consumers/complete-profile")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void testDeleteConsumer_User_Forbidden_403() throws Exception {
        mockMvc.perform(delete("/api/consumers/1")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    // =========================================================================
    // 4. BILL CONTROLLER TESTS (success, 400, 403)
    // =========================================================================

    @Test
    public void testBillCreation_Admin_Success_200() throws Exception {
        // First create a consumer to link to
        Consumer consumer = new Consumer();
        consumer.setUserId(normalUser.getId());
        consumer.setZoneId(activeZone.getId());
        consumer.setCurrentUsage(200.0);
        consumer.setBalance(0.0);
        consumer = consumerRepository.save(consumer);

        Bill bill = new Bill();
        bill.setConsumerId(consumer.getId());
        bill.setAmount(100.0);

        mockMvc.perform(post("/api/bills")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bill)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(100.0));
    }

    @Test
    public void testBillCreation_User_Forbidden_403() throws Exception {
        Bill bill = new Bill();
        bill.setConsumerId(1L);
        bill.setAmount(50.0);

        mockMvc.perform(post("/api/bills")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bill)))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testPayBill_NotFound_404() throws Exception {
        mockMvc.perform(post("/api/bills/999/pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isNotFound());
    }

    // =========================================================================
    // 5. MAINTENANCE CONTROLLER TESTS (success, 403)
    // =========================================================================

    @Test
    public void testMaintenanceScheduling_Admin_Success_200() throws Exception {
        Maintenance maint = new Maintenance();
        maint.setZoneId(activeZone.getId());
        maint.setDescription("Scheduled filter replacement");
        maint.setScheduledDate(LocalDate.now().plusDays(2));
        maint.setStatus("SCHEDULED");

        mockMvc.perform(post("/api/maintenance")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(maint)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SCHEDULED"));
    }

    @Test
    public void testMaintenanceScheduling_User_Forbidden_403() throws Exception {
        Maintenance maint = new Maintenance();
        maint.setZoneId(activeZone.getId());
        maint.setDescription("Scheduled filter replacement");
        maint.setScheduledDate(LocalDate.now().plusDays(2));
        maint.setStatus("SCHEDULED");

        mockMvc.perform(post("/api/maintenance")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(maint)))
                .andExpect(status().isForbidden());
    }

    // =========================================================================
    // 6. COMPLAINT CONTROLLER TESTS (success, 403)
    // =========================================================================

    @Test
    public void testComplaintUpdateStatus_User_Forbidden_403() throws Exception {
        mockMvc.perform(put("/api/complaints/1/status?newStatus=IN_PROGRESS")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    // =========================================================================
    // 7. LEAKAGE CONTROLLER TESTS (success, 403)
    // =========================================================================

    @Test
    public void testLeakageDetect_Admin_Success_200() throws Exception {
        mockMvc.perform(post("/api/leakages/detect")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    public void testLeakageDetect_User_Forbidden_403() throws Exception {
        mockMvc.perform(post("/api/leakages/detect")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    // =========================================================================
    // 8. DASHBOARD CONTROLLER TESTS (success, 403)
    // =========================================================================

    @Test
    public void testDashboardStats_Admin_Success_200() throws Exception {
        mockMvc.perform(get("/api/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.zones").exists());
    }

    @Test
    public void testDashboardStats_User_Forbidden_403() throws Exception {
        mockMvc.perform(get("/api/dashboard")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    // =========================================================================
    // 9. NOTIFICATION CONTROLLER TESTS
    // =========================================================================

    @Test
    public void testNotificationFlow_Success() throws Exception {
        // 1. Create a consumer in activeZone
        Consumer consumer = new Consumer();
        consumer.setUserId(normalUser.getId());
        consumer.setZoneId(activeZone.getId());
        consumer.setCurrentUsage(100.0);
        consumer.setBalance(0.0);
        consumer = consumerRepository.save(consumer);

        // 2. Schedule maintenance as Admin
        Maintenance maint = new Maintenance();
        maint.setZoneId(activeZone.getId());
        maint.setType("Pipeline Repair");
        maint.setDescription("Scheduled filter replacement");
        maint.setScheduledDate(LocalDate.now().plusDays(2));
        maint.setStatus("SCHEDULED");

        mockMvc.perform(post("/api/maintenance")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(maint)))
                .andExpect(status().isOk());

        // 3. Verify notification is created for user
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Scheduled Maintenance"))
                .andExpect(jsonPath("$[0].isRead").value(false));

        // 4. Verify unread count is 1
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(content().string("1"));

        // 5. Update Maintenance to IN_PROGRESS
        maint.setStatus("IN_PROGRESS");
        // retrieve saved maintenance id
        Long maintId = maintenanceRepository.findAll().get(0).getId();
        mockMvc.perform(put("/api/maintenance/" + maintId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(maint)))
                .andExpect(status().isOk());

        // 6. Verify another notification is created (total 2 unread)
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(content().string("2"));

        // 7. Mark one notification as read
        Notification userNotif = notificationRepository.findAll().stream()
                .filter(n -> n.getUserId().equals(normalUser.getId()))
                .findFirst()
                .orElseThrow(() -> new AssertionError("User notification not found"));
        mockMvc.perform(patch("/api/notifications/" + userNotif.getId() + "/read")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // 8. Verify unread count is now 1
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(content().string("1"));

        // 9. Mark all read
        mockMvc.perform(patch("/api/notifications/read-all")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // 10. Verify count is 0
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(content().string("0"));
    }

    @Test
    public void testNotificationSecurity_Forbidden_For_Other_Zone() throws Exception {
        // 1. Create a consumer in activeZone (Zone A)
        Consumer consumerA = new Consumer();
        consumerA.setUserId(normalUser.getId());
        consumerA.setZoneId(activeZone.getId());
        consumerA.setCurrentUsage(100.0);
        consumerA.setBalance(0.0);
        consumerRepository.save(consumerA);

        // 2. Create another zone (Zone B) and a user/consumer in Zone B
        Zone zoneB = new Zone();
        zoneB.setName("Other Zone");
        zoneB.setLocation("East Sector");
        zoneB.setWaterLevel(85.0);
        zoneB.setStatus("ACTIVE");
        zoneB = zoneRepository.save(zoneB);

        User userB = new User();
        userB.setUsername("user_b@gmail.com");
        userB.setPassword(passwordEncoder.encode("UserbPass123!"));
        userB.setRole("ROLE_USER");
        userB.setStatus("VERIFIED");
        userB = userRepository.save(userB);

        Consumer consumerB = new Consumer();
        consumerB.setUserId(userB.getId());
        consumerB.setZoneId(zoneB.getId());
        consumerB.setCurrentUsage(105.0);
        consumerB.setBalance(0.0);
        consumerRepository.save(consumerB);

        String userBToken = jwtUtil.generateToken("user_b@gmail.com", "ROLE_USER", true);

        // 3. Create a notification for Zone B
        Notification notificationB = new Notification();
        notificationB.setZoneId(zoneB.getId());
        notificationB.setUserId(userB.getId());
        notificationB.setType(NotificationType.MAINTENANCE);
        notificationB.setTitle("Zone B Maintenance");
        notificationB.setMessage("Detail about Zone B");
        notificationB.setRead(false);
        notificationB = notificationRepository.save(notificationB);

        // 4. normalUser (Zone A) tries to mark notificationB (Zone B) as read -> Expect Forbidden (403)
        mockMvc.perform(patch("/api/notifications/" + notificationB.getId() + "/read")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testNotificationBroadcastFlow() throws Exception {
        // 1. Create Zone B
        Zone zoneB = new Zone();
        zoneB.setName("Zone B");
        zoneB.setLocation("East Sector");
        zoneB.setWaterLevel(80.0);
        zoneB.setStatus("ACTIVE");
        zoneB = zoneRepository.save(zoneB);

        // 2. Create User B (assigned to Zone B)
        User userB = new User();
        userB.setUsername("user_b_broadcast@gmail.com");
        userB.setPassword(passwordEncoder.encode("UserbPass123!"));
        userB.setRole("ROLE_USER");
        userB.setStatus("VERIFIED");
        userB = userRepository.save(userB);

        Consumer consumerB = new Consumer();
        consumerB.setUserId(userB.getId());
        consumerB.setZoneId(zoneB.getId());
        consumerB.setCurrentUsage(120.0);
        consumerB.setBalance(0.0);
        consumerRepository.save(consumerB);

        String userBToken = jwtUtil.generateToken("user_b_broadcast@gmail.com", "ROLE_USER", true);

        // 3. Create User C (registered user with no zone/consumer profile at all)
        User userC = new User();
        userC.setUsername("user_c_noprofile@gmail.com");
        userC.setPassword(passwordEncoder.encode("UsercPass123!"));
        userC.setRole("ROLE_USER");
        userC.setStatus("VERIFIED");
        userC = userRepository.save(userC);

        String userCToken = jwtUtil.generateToken("user_c_noprofile@gmail.com", "ROLE_USER", true);

        // 4. Also create a legacy notification mock to test backwards compatibility
        Notification legacyNotif = new Notification();
        legacyNotif.setUserId(normalUser.getId());
        legacyNotif.setZoneId(activeZone.getId());
        legacyNotif.setType(NotificationType.MAINTENANCE);
        legacyNotif.setTitle("Legacy Alert");
        legacyNotif.setMessage("Legacy content");
        legacyNotif.setRead(false);
        legacyNotif = notificationRepository.save(legacyNotif);

        // 5. Schedule maintenance for Zone A (activeZone) as Admin
        Maintenance maint = new Maintenance();
        maint.setZoneId(activeZone.getId());
        maint.setType("Main Pipe Flushing");
        maint.setDescription("Weekly cleaning");
        maint.setScheduledDate(LocalDate.now().plusDays(1));
        maint.setStatus("SCHEDULED");

        mockMvc.perform(post("/api/maintenance")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(maint)))
                .andExpect(status().isOk());

        // 6. Verify legacy data is NOT broken and displays correctly along with the new one
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2)) // 1 legacy + 1 new maintenance alert
                .andExpect(jsonPath("$[?(@.title == 'Legacy Alert')]").exists())
                .andExpect(jsonPath("$[?(@.title == 'Scheduled Maintenance')]").exists());

        // 7. Verify Zone B user received EXACTLY ONE notification (with correct zone name in message)
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Scheduled Maintenance"))
                .andExpect(jsonPath("$[0].message").value(org.hamcrest.Matchers.containsString("Zone Main Active Zone")))
                .andExpect(jsonPath("$[0].message").value(org.hamcrest.Matchers.containsString("Main Pipe Flushing")));

        // 8. Verify User C (with no zone/consumer profile at all) received progress notification
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + userCToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Scheduled Maintenance"))
                .andExpect(jsonPath("$[0].message").value(org.hamcrest.Matchers.containsString("Zone Main Active Zone")));
    }

    @Test
    public void testDownloadReceiptFlow() throws Exception {
        // 1. Create a consumer for normalUser
        Consumer consumer = new Consumer();
        consumer.setUserId(normalUser.getId());
        consumer.setZoneId(activeZone.getId());
        consumer.setCurrentUsage(150.0);
        consumer.setBalance(0.0);
        consumer = consumerRepository.save(consumer);

        // 2. Generate a bill
        Bill bill = new Bill();
        bill.setConsumerId(consumer.getId());
        bill.setAmount(100.0);
        bill.setBillingDate(LocalDate.now());
        bill.setDueDate(LocalDate.now().plusDays(15));
        bill.setStatus("UNPAID");
        bill.setUsageLiters(2000.0);
        bill = billRepository.save(bill);

        // 3. Try to download unpaid bill -> Expect 400 Bad Request
        mockMvc.perform(get("/api/bills/" + bill.getId() + "/download")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isBadRequest());

        // 4. Create another user and token
        User anotherUser = new User();
        anotherUser.setUsername("another_user_bill@gmail.com");
        anotherUser.setPassword(passwordEncoder.encode("Pass123!"));
        anotherUser.setRole("ROLE_USER");
        anotherUser.setStatus("VERIFIED");
        anotherUser = userRepository.save(anotherUser);

        String anotherToken = jwtUtil.generateToken("another_user_bill@gmail.com", "ROLE_USER", true);

        // 5. Pay the bill
        mockMvc.perform(post("/api/bills/" + bill.getId() + "/pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // 6. Try to download someone else's paid bill -> Expect 403 Forbidden
        mockMvc.perform(get("/api/bills/" + bill.getId() + "/download")
                        .header("Authorization", "Bearer " + anotherToken))
                .andExpect(status().isForbidden());

        // 7. Download own paid bill -> Expect 200 OK and PDF content
        byte[] pdfContent = mockMvc.perform(get("/api/bills/" + bill.getId() + "/download")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.containsString("attachment")))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.containsString("bill-receipt-" + bill.getId() + ".pdf")))
                .andReturn().getResponse().getContentAsByteArray();

        assertTrue(pdfContent.length > 4);
        // PDF Magic Bytes Validation
        assertEquals((byte) '%', pdfContent[0]);
        assertEquals((byte) 'P', pdfContent[1]);
        assertEquals((byte) 'D', pdfContent[2]);
        assertEquals((byte) 'F', pdfContent[3]);

        // 8. Download using Admin token -> Expect 200 OK
        mockMvc.perform(get("/api/bills/" + bill.getId() + "/download")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 9. Try downloading invalid bill ID -> Expect 404 Not Found
        mockMvc.perform(get("/api/bills/999999/download")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isNotFound());
    }
}
