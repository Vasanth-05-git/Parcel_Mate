package com.example.backend.controller;

import com.example.backend.model.IdentityVerification;
import com.example.backend.model.User;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.AadhaarEkycService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/identity")
public class IdentityController {

    private final UserRepository userRepository;
    private final AadhaarEkycService aadhaarEkycService;

    public IdentityController(UserRepository userRepository, AadhaarEkycService aadhaarEkycService) {
        this.userRepository = userRepository;
        this.aadhaarEkycService = aadhaarEkycService;
    }

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByEmail(auth.getName()).orElseThrow();
    }

    @GetMapping("/status")
    public ResponseEntity<?> getVerificationStatus() {
        User user = getAuthenticatedUser();
        IdentityVerification record = aadhaarEkycService.getOrInitVerification(user);
        return ResponseEntity.ok(aadhaarEkycService.toSafeResponse(record));
    }

    @PostMapping("/aadhaar-ekyc")
    public ResponseEntity<?> verifyAadhaarEkyc(
            @RequestParam("file") MultipartFile file,
            @RequestParam("shareCode") String shareCode,
            @RequestParam(value = "consent", defaultValue = "false") boolean consent) {
        try {
            User user = getAuthenticatedUser();
            IdentityVerification result = aadhaarEkycService.verifyAadhaarOfflineEkyc(user, file, shareCode, consent);
            return ResponseEntity.ok(aadhaarEkycService.toSafeResponse(result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to process Aadhaar Offline e-KYC verification right now."));
        }
    }

    @PostMapping("/alternative")
    public ResponseEntity<?> submitAlternativeId(
            @RequestParam("file") MultipartFile file,
            @RequestParam("idType") String idType,
            @RequestParam(value = "consent", defaultValue = "false") boolean consent) {
        try {
            User user = getAuthenticatedUser();
            IdentityVerification result = aadhaarEkycService.submitAlternativeGovtId(user, file, idType, consent);
            return ResponseEntity.ok(aadhaarEkycService.toSafeResponse(result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to submit government ID verification right now."));
        }
    }
}
