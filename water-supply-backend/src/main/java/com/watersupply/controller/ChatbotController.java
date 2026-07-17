package com.watersupply.controller;

import com.watersupply.entity.ChatMessage;
import com.watersupply.entity.User;
import com.watersupply.repository.UserRepository;
import com.watersupply.service.ChatbotService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chatbot")
@CrossOrigin(origins = "http://localhost:3000")
public class ChatbotController {

    private final ChatbotService chatbotService;
    private final UserRepository userRepository;

    public ChatbotController(ChatbotService chatbotService,
                             UserRepository userRepository) {
        this.chatbotService = chatbotService;
        this.userRepository = userRepository;
    }

    /**
     * POST /api/chatbot/message
     * Body: { "message": "..." }
     * Returns: { "reply": "...", "sender": "BOT" }
     */
    @PostMapping("/message")
    public ResponseEntity<?> sendMessage(@RequestBody Map<String, String> body) {
        String message = body.get("message");
        if (message == null || message.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Message cannot be empty"));
        }

        // Resolve logged-in user
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username).orElse(null);
        Long userId = user != null ? user.getId() : null;

        // Save user message
        if (userId != null) {
            chatbotService.saveMessage(userId, "USER", message);
        }

        // Generate bot reply
        String reply = chatbotService.processMessage(message, userId);

        // Save bot reply
        if (userId != null) {
            chatbotService.saveMessage(userId, "BOT", reply);
        }

        return ResponseEntity.ok(Map.of(
                "reply", reply,
                "sender", "BOT"
        ));
    }

    /**
     * GET /api/chatbot/history
     * Returns chat history for the logged-in user.
     */
    @GetMapping("/history")
    public ResponseEntity<?> getChatHistory() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }
        List<ChatMessage> history = chatbotService.getChatHistory(user.getId());
        return ResponseEntity.ok(history);
    }
}
