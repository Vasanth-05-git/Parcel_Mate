package com.example.backend.controller;

import com.example.backend.model.IdentityVerification;
import com.example.backend.model.ParcelRequest;
import com.example.backend.model.Review;
import com.example.backend.model.Route;
import com.example.backend.model.User;
import com.example.backend.model.VerificationStatus;
import com.example.backend.repository.IdentityVerificationRepository;
import com.example.backend.repository.ParcelRequestRepository;
import com.example.backend.repository.ReviewRepository;
import com.example.backend.repository.RouteRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserRepository userRepository;
    private final ParcelRequestRepository parcelRequestRepository;
    private final RouteRepository routeRepository;
    private final ReviewRepository reviewRepository;
    private final IdentityVerificationRepository identityVerificationRepository;

    public ProfileController(UserRepository userRepository,
            ParcelRequestRepository parcelRequestRepository,
            RouteRepository routeRepository,
            ReviewRepository reviewRepository,
            IdentityVerificationRepository identityVerificationRepository) {
        this.userRepository = userRepository;
        this.parcelRequestRepository = parcelRequestRepository;
        this.routeRepository = routeRepository;
        this.reviewRepository = reviewRepository;
        this.identityVerificationRepository = identityVerificationRepository;
    }

    @GetMapping
    public ResponseEntity<?> getMyProfile() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        // Derive firstName/lastName fallback from name if not yet split
        String firstName = user.getFirstName();
        String lastName = user.getLastName();
        if ((firstName == null || firstName.isBlank()) && user.getName() != null && !user.getName().isBlank()) {
            String[] parts = user.getName().trim().split("\\s+", 2);
            firstName = parts[0];
            lastName = parts.length > 1 ? parts[1] : "";
        }

        // Gather past orders (as Sender and as Carrier)
        List<ParcelRequest> sentOrders = parcelRequestRepository.findBySenderId(user.getId());
        List<Route> myRoutes = routeRepository.findByTravellerId(user.getId());
        List<String> myRouteIds = myRoutes.stream().map(Route::getId).collect(Collectors.toList());
        List<ParcelRequest> carriedOrders = myRouteIds.isEmpty()
                ? List.of()
                : parcelRequestRepository.findByRouteIdIn(myRouteIds);

        List<ParcelRequest> allOrders = new ArrayList<>();
        allOrders.addAll(sentOrders);
        for (ParcelRequest r : carriedOrders) {
            if (allOrders.stream().noneMatch(existing -> existing.getId().equals(r.getId()))) {
                allOrders.add(r);
            }
        }

        // Filter to past/completed orders (DELIVERED, CANCELLED, DECLINED) - prioritize DELIVERED
        List<ParcelRequest> pastRequests = allOrders.stream()
                .filter(r -> List.of("DELIVERED", "CANCELLED", "DECLINED").contains(r.getStatus()))
                .collect(Collectors.toList());

        List<String> routeIds = pastRequests.stream().map(ParcelRequest::getRouteId).distinct()
                .collect(Collectors.toList());
        Map<String, Route> routeMap = routeIds.isEmpty() ? Map.of()
                : routeRepository.findAllById(routeIds).stream()
                        .collect(Collectors.toMap(Route::getId, r -> r, (a, b) -> a));

        List<String> reqIds = pastRequests.stream().map(ParcelRequest::getId).collect(Collectors.toList());
        Map<String, Review> reviewByReq = reqIds.isEmpty() ? Map.of()
                : reviewRepository.findByRequestIdIn(reqIds).stream()
                        .collect(Collectors.toMap(Review::getRequestId, rev -> rev, (a, b) -> a));

        List<Map<String, Object>> pastOrders = new ArrayList<>();
        for (ParcelRequest req : pastRequests) {
            Route route = routeMap.get(req.getRouteId());
            Review rev = reviewByReq.get(req.getId());
            boolean isSender = user.getId().equals(req.getSenderId());

            Map<String, Object> order = new LinkedHashMap<>();
            order.put("requestId", req.getId());
            order.put("role", isSender ? "SENDER" : "CARRIER");
            order.put("parcelDescription", req.getParcelDescription());
            order.put("status", req.getStatus());
            order.put("pickupLocation", route != null ? route.getOriginCity() : "Unknown");
            order.put("deliveryLocation", route != null ? route.getDestinationCity() : "Unknown");
            order.put("travelDate", route != null && route.getTravelDate() != null ? route.getTravelDate() : null);
            order.put("counterpartyName", isSender
                    ? (route != null ? route.getTravellerName() : "Carrier")
                    : req.getSenderName());
            order.put("ratingGiven", rev != null ? rev.getRating() : null);
            order.put("reviewComment", rev != null ? rev.getComment() : null);
            pastOrders.add(order);
        }

        List<Review> reviewsReceived = reviewRepository.findByTargetUserId(user.getId());

        IdentityVerification verification = identityVerificationRepository.findFirstByUserId(user.getId()).orElse(null);
        VerificationStatus vStatus = verification != null && verification.getStatus() != null
                ? verification.getStatus()
                : (user.getVerificationStatus() != null ? user.getVerificationStatus() : VerificationStatus.NOT_VERIFIED);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", user.getId());
        response.put("firstName", firstName != null ? firstName : "");
        response.put("lastName", lastName != null ? lastName : "");
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("phone", user.getPhone() != null ? user.getPhone() : "");
        response.put("gender", user.getGender() != null ? user.getGender() : "");
        response.put("profilePhoto", user.getProfilePhoto() != null ? user.getProfilePhoto() : "");
        response.put("idVerified", vStatus == VerificationStatus.VERIFIED);
        response.put("verificationStatus", vStatus.name());
        response.put("verificationMethod", verification != null ? verification.getMethod() : null);
        response.put("maskedAadhaar", verification != null ? verification.getMaskedAadhaar() : null);
        response.put("altIdType", verification != null ? verification.getAltIdType() : null);
        response.put("altIdFileName", verification != null ? verification.getAltIdFileName() : null);
        response.put("verifiedAt", verification != null ? verification.getVerifiedAt() : null);
        response.put("verificationFailureReason", verification != null ? verification.getFailureReason() : null);
        response.put("profileComplete", user.isProfileComplete());
        response.put("averageRating", user.getAverageRating() != null ? user.getAverageRating() : 0.0);
        response.put("reviewCount", user.getReviewCount() != null ? user.getReviewCount() : 0);
        response.put("pastOrders", pastOrders);
        response.put("reviewsReceived", reviewsReceived);

        return ResponseEntity.ok(response);
    }

    @PutMapping
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> payload) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        String gender = payload.getOrDefault("gender", "").trim();
        String profilePhoto = payload.get("profilePhoto");

        // Keep existing name/phone from registration; allow optional fallback population only
        if ((user.getFirstName() == null || user.getFirstName().isBlank()) && user.getName() != null) {
            String[] parts = user.getName().trim().split("\\s+", 2);
            user.setFirstName(parts[0]);
            user.setLastName(parts.length > 1 ? parts[1] : "");
        }

        if (!"Male".equalsIgnoreCase(gender) && !"Female".equalsIgnoreCase(gender)) {
            return ResponseEntity.badRequest().body("Gender must be Male or Female.");
        }

        user.setGender("Male".equalsIgnoreCase(gender) ? "Male" : "Female");

        if (profilePhoto != null && !profilePhoto.isBlank()) {
            user.setProfilePhoto(profilePhoto);
        }

        // Users cannot modify verification status, idVerified, or Aadhaar metadata via /api/profile
        userRepository.save(user);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "Profile updated successfully");
        result.put("name", user.getName());
        result.put("profileComplete", user.isProfileComplete());
        result.put("idVerified", user.isIdVerified());
        result.put("verificationStatus",
                user.getVerificationStatus() != null ? user.getVerificationStatus().name() : VerificationStatus.NOT_VERIFIED.name());
        return ResponseEntity.ok(result);
    }
}
