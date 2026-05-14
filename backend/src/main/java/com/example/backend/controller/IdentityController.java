package com.example.backend.controller;

import com.example.backend.model.IdentityVerification;
import com.example.backend.model.User;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.StorageService;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/identity")
public class IdentityController {

    private final UserRepository userRepository;
    private final StorageService storageService;
    private final MongoTemplate mongoTemplate;

    public IdentityController(UserRepository userRepository, StorageService storageService,
            MongoTemplate mongoTemplate) {
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.mongoTemplate = mongoTemplate;
    }

    @PostMapping("/verify")
    public ResponseEntity<?> uploadIdentity(
            @RequestParam("aadhaar") String aadhaar,
            @RequestParam("file") MultipartFile file) {

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        String fileUrl = storageService.store(file);

        IdentityVerification verification = new IdentityVerification();
        verification.setUserId(user.getId());
        verification.setAadhaarNumber(aadhaar); // In real app, hash or mask this
        verification.setIdProofUrl(fileUrl);
        verification.setVerified(true); // Auto-verify for MVP

        mongoTemplate.save(verification);

        return ResponseEntity.ok("Identity verified successfully");
    }
}
