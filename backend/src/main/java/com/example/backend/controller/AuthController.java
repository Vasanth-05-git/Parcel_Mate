package com.example.backend.controller;

import com.example.backend.dto.AuthDto;
import com.example.backend.model.RegistrationOtp;
import com.example.backend.model.User;
import com.example.backend.repository.RegistrationOtpRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.security.JwtUtil;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.Collections;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final RegistrationOtpRepository registrationOtpRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final SecureRandom random = new SecureRandom();

    public AuthController(UserRepository userRepository,
            RegistrationOtpRepository registrationOtpRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.registrationOtpRepository = registrationOtpRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
    }

    private String generateOtp() {
        return String.format("%06d", random.nextInt(1000000));
    }

    @PostMapping("/send-registration-otps")
    public ResponseEntity<?> sendRegistrationOtps(@RequestBody Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim();
        String phone = payload.getOrDefault("phone", "").trim();

        if (email.isEmpty() || phone.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Both email address and phone number are required."));
        }
        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Error: Email is already in use!"));
        }

        String emailOtp = generateOtp();
        String phoneOtp = generateOtp();

        RegistrationOtp otpRecord = registrationOtpRepository.findByEmailAndPhone(email, phone)
                .orElse(new RegistrationOtp());
        otpRecord.setEmail(email);
        otpRecord.setPhone(phone);
        otpRecord.setEmailOtp(emailOtp);
        otpRecord.setPhoneOtp(phoneOtp);
        otpRecord.setEmailVerified(false);
        otpRecord.setPhoneVerified(false);
        otpRecord.setExpiresAt(new Date(System.currentTimeMillis() + 10 * 60 * 1000)); // 10 minutes
        registrationOtpRepository.save(otpRecord);

        // Log OTPs for local/dev testing when external email/SMS providers are not configured
        System.out.println("[EMAIL OTP] To " + email + ": " + emailOtp);
        System.out.println("[PHONE OTP] To " + phone + ": " + phoneOtp);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("message", "Separate OTPs have been sent to your email address and phone number.");
        resp.put("devEmailOtp", emailOtp);
        resp.put("devPhoneOtp", phoneOtp);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/verify-registration-otps")
    public ResponseEntity<?> verifyRegistrationOtps(@RequestBody Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim();
        String phone = payload.getOrDefault("phone", "").trim();
        String emailOtp = payload.getOrDefault("emailOtp", "").trim();
        String phoneOtp = payload.getOrDefault("phoneOtp", "").trim();

        if (email.isEmpty() || phone.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and phone are required."));
        }

        RegistrationOtp otpRecord = registrationOtpRepository.findByEmailAndPhone(email, phone).orElse(null);
        if (otpRecord == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "No OTP request found. Please send OTPs first."));
        }
        if (otpRecord.getExpiresAt() == null || otpRecord.getExpiresAt().before(new Date())) {
            return ResponseEntity.badRequest().body(Map.of("message", "OTPs have expired. Please request new OTPs."));
        }
        if (!emailOtp.equals(otpRecord.getEmailOtp())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid Email OTP. Please check and try again."));
        }
        if (!phoneOtp.equals(otpRecord.getPhoneOtp())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid Phone OTP. Please check and try again."));
        }

        otpRecord.setEmailVerified(true);
        otpRecord.setPhoneVerified(true);
        registrationOtpRepository.save(otpRecord);

        return ResponseEntity.ok(Map.of(
                "message", "Email and phone number verified successfully!",
                "emailVerified", true,
                "phoneVerified", true));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthDto.RegisterRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim() : "";
        String phone = request.getPhone() != null ? request.getPhone().trim() : "";

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Error: Email is already in use!"));
        }

        RegistrationOtp otpRecord = registrationOtpRepository.findByEmailAndPhone(email, phone).orElse(null);
        if (otpRecord == null || !otpRecord.isEmailVerified() || !otpRecord.isPhoneVerified()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Please verify both your email address and phone number with OTPs before completing registration."));
        }
        if (otpRecord.getExpiresAt() == null || otpRecord.getExpiresAt().before(new Date())) {
            return ResponseEntity.badRequest().body(Map.of("message", "OTP verification expired. Please verify again."));
        }

        User user = new User();
        user.setName(request.getName());
        if (request.getName() != null && !request.getName().isBlank()) {
            String[] parts = request.getName().trim().split("\\s+", 2);
            user.setFirstName(parts[0]);
            user.setLastName(parts.length > 1 ? parts[1] : "");
        }
        user.setEmail(email);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRoles(Collections.emptyList());
        user.setEmailVerified(true);
        user.setPhoneVerified(true);

        userRepository.save(user);
        registrationOtpRepository.deleteByEmail(email);

        return ResponseEntity.ok("User registered successfully!");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthDto.LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserDetails userDetails = (UserDetails) authentication.getPrincipal();

        User user = userRepository.findByEmail(request.getEmail()).orElseThrow();
        String jwt = jwtUtil.generateToken(userDetails);

        return ResponseEntity.ok(new AuthDto.AuthResponse(
                jwt, user.getId(), user.getEmail(), user.getName(), user.isProfileComplete()));
    }
}
