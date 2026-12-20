package com.example.backend.controller;

import com.example.backend.dto.AuthDto;
import com.example.backend.model.RegistrationOtp;
import com.example.backend.model.User;
import com.example.backend.repository.RegistrationOtpRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.security.JwtUtil;
import com.example.backend.service.OtpDeliveryService;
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
    private final OtpDeliveryService otpDeliveryService;
    private final SecureRandom random = new SecureRandom();

    public AuthController(UserRepository userRepository,
            RegistrationOtpRepository registrationOtpRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager, JwtUtil jwtUtil,
            OtpDeliveryService otpDeliveryService) {
        this.userRepository = userRepository;
        this.registrationOtpRepository = registrationOtpRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.otpDeliveryService = otpDeliveryService;
    }

    private String generateOtp() {
        return String.format("%06d", random.nextInt(1000000));
    }

    @PostMapping("/send-registration-otps")
    public ResponseEntity<?> sendRegistrationOtps(@RequestBody Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim();

        if (email.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email address is required."));
        }
        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Error: Email is already in use!"));
        }

        String emailOtp = generateOtp();

        RegistrationOtp otpRecord = registrationOtpRepository.findFirstByEmail(email)
                .orElse(new RegistrationOtp());
        otpRecord.setEmail(email);
        otpRecord.setEmailOtp(emailOtp);
        otpRecord.setEmailVerified(false);
        otpRecord.setExpiresAt(new Date(System.currentTimeMillis() + 10 * 60 * 1000)); // 10 minutes
        registrationOtpRepository.save(otpRecord);

        boolean emailSent = otpDeliveryService.sendEmailOtp(email, emailOtp);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("message", emailSent
                ? "Verification OTP has been sent to your email address."
                : "OTP generated (check backend console — SMTP failed to send).");
        resp.put("emailSent", emailSent);
        if (!emailSent) {
            resp.put("devEmailOtp", emailOtp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/verify-registration-otps")
    public ResponseEntity<?> verifyRegistrationOtps(@RequestBody Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim();
        String emailOtp = payload.getOrDefault("emailOtp", "").trim();

        if (email.isEmpty() || emailOtp.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and Email OTP are required."));
        }

        RegistrationOtp otpRecord = registrationOtpRepository.findFirstByEmail(email).orElse(null);
        if (otpRecord == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "No OTP request found. Please send the OTP first."));
        }
        if (otpRecord.getExpiresAt() == null || otpRecord.getExpiresAt().before(new Date())) {
            return ResponseEntity.badRequest().body(Map.of("message", "OTP has expired. Please request a new OTP."));
        }
        if (!emailOtp.equals(otpRecord.getEmailOtp())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid Email OTP. Please check and try again."));
        }

        otpRecord.setEmailVerified(true);
        registrationOtpRepository.save(otpRecord);

        return ResponseEntity.ok(Map.of(
                "message", "Email verified successfully!",
                "emailVerified", true));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthDto.RegisterRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim() : "";
        String phone = request.getPhone() != null ? request.getPhone().trim() : "";

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Error: Email is already in use!"));
        }
        if (!phone.isEmpty() && userRepository.existsByPhone(phone)) {
            return ResponseEntity.badRequest().body(Map.of("message", "This mobile number is already registered."));
        }

        RegistrationOtp otpRecord = registrationOtpRepository.findFirstByEmail(email).orElse(null);
        if (otpRecord == null || !otpRecord.isEmailVerified()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Please verify your email address with OTP before completing registration."));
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
        user.setPhoneVerified(false);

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
