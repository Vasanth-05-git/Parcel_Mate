package com.example.backend.controller;

import com.example.backend.model.Message;
import com.example.backend.model.User;
import com.example.backend.repository.MessageRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    public ChatController(MessageRepository messageRepository, UserRepository userRepository) {
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<Message> sendMessage(@RequestBody Message message) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        message.setSenderId(user.getId());
        message.setSenderName(user.getName());
        message.setTimestamp(new Date());

        return ResponseEntity.ok(messageRepository.save(message));
    }

    @GetMapping("/request/{requestId}")
    public ResponseEntity<List<Message>> getMessages(@PathVariable String requestId) {
        // Security check: Ideally check if user belongs to this request (Sender or
        // Carrier)
        // For MVP phase 2, we assume if they have the ID they can read (or add basic
        // check later)
        return ResponseEntity.ok(messageRepository.findByRequestIdOrderByTimestampAsc(requestId));
    }
}
