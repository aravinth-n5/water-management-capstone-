package com.watersupply.service;

import com.watersupply.entity.ChatMessage;
import com.watersupply.entity.Complaint;
import com.watersupply.entity.Consumer;
import com.watersupply.entity.Zone;
import com.watersupply.repository.ChatMessageRepository;
import com.watersupply.repository.ComplaintRepository;
import com.watersupply.repository.ConsumerRepository;
import com.watersupply.repository.ZoneRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ChatbotService {

    private final ZoneRepository zoneRepository;
    private final ComplaintRepository complaintRepository;
    private final ConsumerRepository consumerRepository;
    private final ChatMessageRepository chatMessageRepository;

    public ChatbotService(ZoneRepository zoneRepository,
                          ComplaintRepository complaintRepository,
                          ConsumerRepository consumerRepository,
                          ChatMessageRepository chatMessageRepository) {
        this.zoneRepository = zoneRepository;
        this.complaintRepository = complaintRepository;
        this.consumerRepository = consumerRepository;
        this.chatMessageRepository = chatMessageRepository;
    }

    /**
     * Main NLP dispatcher: detects intent from user message and generates a response.
     */
    public String processMessage(String message, Long userId) {
        String lower = message.toLowerCase().trim();

        // ─── Intent Detection ─────────────────────────────────────────────────

        // Greeting
        if (matchesAny(lower, "hello", "hi", "hey", "good morning", "good evening", "good afternoon", "howdy")) {
            return greeting();
        }

        // Water timing / schedule
        if (matchesAny(lower, "timing", "schedule", "supply time", "water time", "when", "hours")) {
            return getWaterTimingInfo();
        }

        // Zone status
        if (matchesAny(lower, "zone", "area", "supply status", "zone status", "water level", "sector")) {
            return getZoneStatusInfo();
        }

        // Leak / leakage reporting
        if (matchesAny(lower, "leak", "leakage", "pipe burst", "broken pipe", "water flowing", "water wasting")) {
            return handleLeakIntent();
        }

        // Check complaint / complaint status
        if (matchesAny(lower, "complaint status", "my complaint", "ticket status", "check complaint", "complaint", "grievance")) {
            return getComplaintStatusInfo(userId);
        }

        // Bill / payment
        if (matchesAny(lower, "bill", "payment", "invoice", "due", "pay", "amount")) {
            return getBillingInfo();
        }

        // Pressure / quality
        if (matchesAny(lower, "pressure", "low pressure", "quality", "dirty water", "muddy", "smell")) {
            return getQualityInfo();
        }

        // Emergency
        if (matchesAny(lower, "emergency", "urgent", "help", "sos", "critical")) {
            return getEmergencyInfo();
        }

        // Conservation tips
        if (matchesAny(lower, "save water", "conserve", "tip", "advice", "reduce usage")) {
            return getConservationTips();
        }

        // Prediction / forecast
        if (matchesAny(lower, "predict", "forecast", "future usage", "tomorrow", "weekly")) {
            return getPredictionInfo();
        }

        // Thanks
        if (matchesAny(lower, "thank", "thanks", "thank you", "thx", "great", "awesome")) {
            return "You're welcome! 😊 I'm here whenever you need me. Is there anything else I can help you with?";
        }

        // Bye
        if (matchesAny(lower, "bye", "goodbye", "see you", "exit", "quit", "close")) {
            return "Goodbye! 👋 Have a wonderful day. Stay hydrated!";
        }

        // Default fallback
        return getFallbackResponse();
    }

    // ─── Intent Handlers ─────────────────────────────────────────────────────

    private String greeting() {
        return "👋 Hello! I'm AquaBot, your Smart Water Supply Assistant.\n\n" +
               "I can help you with:\n" +
               "• 🕐 Water supply timings\n" +
               "• 📍 Zone & area status\n" +
               "• 💧 Report a leakage or issue\n" +
               "• 📋 Check complaint status\n" +
               "• 💰 Billing information\n" +
               "• 💡 Water saving tips\n\n" +
               "What can I assist you with today?";
    }

    private String getWaterTimingInfo() {
        return "🕐 **Water Supply Schedule:**\n\n" +
               "• **Morning:** 6:00 AM – 9:00 AM\n" +
               "• **Evening:** 5:00 PM – 8:00 PM\n\n" +
               "📌 Supply may vary during maintenance windows or festivals.\n" +
               "💡 Tip: Fill your storage tanks during these hours to avoid shortages.\n\n" +
               "Need help with anything else?";
    }

    private String getZoneStatusInfo() {
        List<Zone> zones = zoneRepository.findAll();
        if (zones.isEmpty()) {
            return "⚠️ No zone data is currently available. Please check back later or contact support.";
        }
        StringBuilder sb = new StringBuilder("📍 **Current Zone Status:**\n\n");
        for (Zone zone : zones) {
            String statusEmoji = "ACTIVE".equals(zone.getStatus()) ? "🟢" : "🔴";
            sb.append(statusEmoji).append(" **").append(zone.getName()).append("**")
              .append(" (").append(zone.getLocation()).append(")")
              .append(" — Level: ").append(zone.getWaterLevel() != null ? zone.getWaterLevel() + "%" : "N/A")
              .append(" | Status: ").append(zone.getStatus())
              .append("\n");
        }
        sb.append("\n💧 Actively maintained zones have 24/7 monitoring. Need more details?");
        return sb.toString();
    }

    private String handleLeakIntent() {
        return "🚰 **Leakage Detected — Let me help!**\n\n" +
               "To report a leakage, please:\n" +
               "1️⃣ Go to the **Leakages** section in the menu\n" +
               "2️⃣ Fill in the location and description\n" +
               "3️⃣ Submit and track your report\n\n" +
               "🚨 For **emergency pipe bursts**, call our 24/7 helpline:\n" +
               "**📞 1800-AQUA-HELP (1800-278-243-57)**\n\n" +
               "Alternatively, file a complaint and our team will respond within **2 hours**.";
    }

    private String getComplaintStatusInfo(Long userId) {
        if (userId == null) {
            return "🔐 Please log in to check your complaint status.";
        }
        Optional<Consumer> consumer = consumerRepository.findByUserId(userId);
        if (consumer.isEmpty()) {
            return "ℹ️ No consumer profile found for your account. Please register as a consumer first.";
        }

        List<Complaint> complaints = complaintRepository.findByConsumerId(consumer.get().getId());
        if (complaints.isEmpty()) {
            return "✅ You have no active complaints at this time!\n\n" +
                   "To file a new complaint, visit the **Complaints** section in the menu.";
        }

        StringBuilder sb = new StringBuilder("📋 **Your Complaint Status:**\n\n");
        int shown = Math.min(3, complaints.size());
        for (int i = 0; i < shown; i++) {
            Complaint c = complaints.get(i);
            String statusEmoji = switch (c.getStatus()) {
                case "RESOLVED" -> "✅";
                case "IN_PROGRESS" -> "🔄";
                default -> "📤";
            };
            sb.append(statusEmoji).append(" **").append(c.getTitle()).append("**")
              .append(" — ").append(c.getStatus())
              .append(" (ID #").append(c.getId()).append(")\n");
        }
        if (complaints.size() > 3) {
            sb.append("\n...and ").append(complaints.size() - 3).append(" more. Visit **Complaints** page for full list.");
        }
        return sb.toString();
    }

    private String getBillingInfo() {
        return "💰 **Billing Information:**\n\n" +
               "• Bills are generated on the **1st of every month**\n" +
               "• Payment due within **15 days** of bill generation\n" +
               "• Rate: **₹5 per 100 Liters** consumed\n\n" +
               "📱 To view or pay your bill, visit the **Bills** section in the menu.\n" +
               "💳 Accepted payments: UPI, Debit/Credit Card, Net Banking\n\n" +
               "Need more help?";
    }

    private String getQualityInfo() {
        return "💧 **Water Quality & Pressure Info:**\n\n" +
               "If you're experiencing low pressure or quality issues:\n\n" +
               "1️⃣ **Check** if your zone is under maintenance (see Zone Status)\n" +
               "2️⃣ **File a complaint** in the Complaints section with details\n" +
               "3️⃣ Our team will investigate within **24 hours**\n\n" +
               "🔬 Water quality is tested biweekly at treatment plants.\n" +
               "📞 Emergency quality issues: **1800-AQUA-HELP**";
    }

    private String getEmergencyInfo() {
        return "🚨 **Emergency Water Supply Assistance:**\n\n" +
               "• **24/7 Helpline:** 📞 1800-AQUA-HELP\n" +
               "• **WhatsApp Support:** +91-98765-43210\n" +
               "• **Email:** emergency@aquasupply.gov\n\n" +
               "For **immediate** pipe bursts or major leaks, our emergency team responds within **30 minutes**.\n\n" +
               "Stay safe! Is there anything specific I can assist with?";
    }

    private String getConservationTips() {
        return "💡 **Water Conservation Tips:**\n\n" +
               "• 🚿 Take shorter showers (under 5 minutes saves 50L!)\n" +
               "• 🪣 Fix leaky taps — 1 drip/sec wastes 11,000L/year\n" +
               "• 🌱 Water plants in early morning to reduce evaporation\n" +
               "• 🍽️ Use dishwasher/washing machine only when full\n" +
               "• 🚗 Use a bucket instead of hose for car washing\n" +
               "• 🔄 Reuse RO reject water for mopping/gardening\n\n" +
               "Every drop counts! 💧";
    }

    private String getPredictionInfo() {
        return "📊 **Water Usage Predictions:**\n\n" +
               "Our AI system analyzes historical consumption patterns to forecast:\n" +
               "• Tomorrow's expected water usage per zone\n" +
               "• Weekly trend analysis\n" +
               "• Anomaly detection for unusual spikes\n\n" +
               "🔍 **Admins** can view detailed prediction charts on the main dashboard under the **Smart Analytics** panel.\n\n" +
               "Would you like to know anything specific about your zone's usage?";
    }

    private String getFallbackResponse() {
        return "🤔 I'm not sure I understood that. Here's what I can help with:\n\n" +
               "Try asking me about:\n" +
               "• \"**Water timing**\" — supply schedule\n" +
               "• \"**Zone status**\" — area water levels\n" +
               "• \"**Report leak**\" — leakage reporting\n" +
               "• \"**My complaint**\" — complaint status\n" +
               "• \"**My bill**\" — billing info\n" +
               "• \"**Save water**\" — conservation tips\n\n" +
               "Or type **hello** to start over! 😊";
    }

    // ─── Utility ─────────────────────────────────────────────────────────────

    private boolean matchesAny(String input, String... keywords) {
        for (String kw : keywords) {
            if (input.contains(kw)) return true;
        }
        return false;
    }

    /**
     * Save a message (user or bot) to chat history.
     */
    public ChatMessage saveMessage(Long userId, String sender, String message) {
        ChatMessage msg = new ChatMessage();
        msg.setUserId(userId);
        msg.setSender(sender);
        msg.setMessage(message);
        return chatMessageRepository.save(msg);
    }

    /**
     * Get chat history for a user.
     */
    public List<ChatMessage> getChatHistory(Long userId) {
        return chatMessageRepository.findByUserIdOrderBySentAtAsc(userId);
    }
}
