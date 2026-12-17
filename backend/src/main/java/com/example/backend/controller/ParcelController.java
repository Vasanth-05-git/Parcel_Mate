package com.example.backend.controller;

import com.example.backend.dto.ParcelRequestResponse;
import com.example.backend.model.ParcelRequest;
import com.example.backend.model.Review;
import com.example.backend.model.Route;
import com.example.backend.model.User;
import com.example.backend.repository.ParcelRequestRepository;
import com.example.backend.repository.ReviewRepository;
import com.example.backend.repository.RouteRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/requests")
public class ParcelController {

    private final ParcelRequestRepository parcelRequestRepository;
    private final RouteRepository routeRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final SecureRandom random = new SecureRandom();

    public ParcelController(ParcelRequestRepository parcelRequestRepository, RouteRepository routeRepository,
            UserRepository userRepository, ReviewRepository reviewRepository) {
        this.parcelRequestRepository = parcelRequestRepository;
        this.routeRepository = routeRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
    }

    private String generateOtp() {
        return String.format("%06d", random.nextInt(1000000));
    }

    private ParcelRequestResponse toResponse(ParcelRequest req, Route route, User carrier, Integer ratingGiven,
            boolean includeOtpsForSender) {
        ParcelRequestResponse dto = new ParcelRequestResponse();
        dto.setId(req.getId());
        dto.setRouteId(req.getRouteId());
        dto.setParcelDescription(req.getParcelDescription());
        dto.setStatus(req.getStatus());
        dto.setSenderId(req.getSenderId());
        dto.setSenderName(req.getSenderName());
        dto.setPickupVerified(req.isPickupVerified());
        dto.setDeliveryVerified(req.isDeliveryVerified());
        dto.setRatingGiven(ratingGiven);

        if (includeOtpsForSender) {
            dto.setPickupOtp(req.getPickupOtp());
            dto.setDeliveryOtp(req.getDeliveryOtp());
        }

        if (route != null) {
            dto.setTravellerId(route.getTravellerId());
            dto.setTravellerName(route.getTravellerName());
            dto.setTravellerRating(carrier != null && carrier.getAverageRating() != null
                    ? carrier.getAverageRating()
                    : route.getTravellerRating());
            dto.setOrigin(route.getOriginCity());
            dto.setDestination(route.getDestinationCity());
            dto.setTravelDate(route.getTravelDate() != null ? route.getTravelDate().toString() : null);
        }
        return dto;
    }

    private List<ParcelRequestResponse> enrichRequests(List<ParcelRequest> requests, boolean includeOtpsForSender) {
        if (requests.isEmpty()) {
            return List.of();
        }
        List<String> routeIds = requests.stream().map(ParcelRequest::getRouteId).distinct().collect(Collectors.toList());
        Map<String, Route> routeMap = routeRepository.findAllById(routeIds).stream()
                .collect(Collectors.toMap(Route::getId, r -> r, (a, b) -> a));

        List<String> carrierIds = routeMap.values().stream()
                .map(Route::getTravellerId).distinct().collect(Collectors.toList());
        Map<String, User> carrierMap = userRepository.findAllById(carrierIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u, (a, b) -> a));

        List<String> reqIds = requests.stream().map(ParcelRequest::getId).collect(Collectors.toList());
        Map<String, Integer> reviewMap = reviewRepository.findByRequestIdIn(reqIds).stream()
                .collect(Collectors.toMap(Review::getRequestId, Review::getRating, (a, b) -> a));

        return requests.stream().map(req -> {
            Route route = routeMap.get(req.getRouteId());
            User carrier = route != null ? carrierMap.get(route.getTravellerId()) : null;
            return toResponse(req, route, carrier, reviewMap.get(req.getId()), includeOtpsForSender);
        }).collect(Collectors.toList());
    }

    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody ParcelRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        if (!user.isProfileComplete()) {
            return ResponseEntity.status(403).body(Map.of(
                    "message", "Please complete your profile and upload government ID proof before sending parcels.",
                    "profileIncomplete", true));
        }

        if (!routeRepository.existsById(request.getRouteId())) {
            return ResponseEntity.badRequest().body("Route not found");
        }

        request.setSenderId(user.getId());
        request.setSenderName(user.getName());
        request.setStatus("REQUESTED");
        request.setPickupVerified(false);
        request.setDeliveryVerified(false);

        return ResponseEntity.ok(parcelRequestRepository.save(request));
    }

    @GetMapping("/sent")
    public ResponseEntity<List<ParcelRequestResponse>> getSentRequests() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        List<ParcelRequest> requests = parcelRequestRepository.findBySenderId(user.getId());
        return ResponseEntity.ok(enrichRequests(requests, true));
    }

    @GetMapping("/received")
    public ResponseEntity<List<ParcelRequestResponse>> getReceivedRequests() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        List<Route> myRoutes = routeRepository.findByTravellerId(user.getId());
        List<String> routeIds = myRoutes.stream().map(Route::getId).collect(Collectors.toList());

        if (routeIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }
        List<ParcelRequest> requests = parcelRequestRepository.findByRouteIdIn(routeIds);
        return ResponseEntity.ok(enrichRequests(requests, false));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable String id, @RequestBody String status) {
        return ResponseEntity.badRequest().body("Use JSON object { \"status\": \"NEW_STATUS\" }");
    }

    @PutMapping("/{id}/update-status")
    public ResponseEntity<?> updateStatusJson(@PathVariable String id,
            @RequestBody Map<String, String> payload) {
        String newStatus = payload.get("status");
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        ParcelRequest request = parcelRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        Route route = routeRepository.findById(request.getRouteId()).orElseThrow();

        boolean isCarrier = route.getTravellerId().equals(user.getId());
        boolean isSender = request.getSenderId().equals(user.getId());

        if (isCarrier) {
            if ("ACCEPTED".equals(newStatus)) {
                if (!user.isProfileComplete()) {
                    return ResponseEntity.status(403).body(Map.of(
                            "message", "Please complete your profile and upload government ID proof before carrying parcels.",
                            "profileIncomplete", true));
                }
                request.setStatus("ACCEPTED");
                if (request.getPickupOtp() == null) {
                    request.setPickupOtp(generateOtp());
                }
                request.setPickupVerified(false);
            } else if ("DECLINED".equals(newStatus)) {
                request.setStatus("DECLINED");
            } else if ("PICKED_UP".equals(newStatus) || "DELIVERED".equals(newStatus)) {
                return ResponseEntity.badRequest().body("OTP verification is required for pickup and delivery.");
            } else {
                return ResponseEntity.badRequest().body("Invalid status for Carrier");
            }
        } else if (isSender) {
            if ("CANCELLED".equals(newStatus)) {
                if ("DELIVERED".equals(request.getStatus()) || "PICKED_UP".equals(request.getStatus())) {
                    return ResponseEntity.badRequest().body("Cannot cancel parcel in transit or delivered");
                }
                request.setStatus("CANCELLED");
            } else {
                return ResponseEntity.status(403).body("Sender can only CANCEL");
            }
        } else {
            return ResponseEntity.status(403).body("Not authorized");
        }

        return ResponseEntity.ok(parcelRequestRepository.save(request));
    }

    @PostMapping("/{id}/verify-pickup")
    public ResponseEntity<?> verifyPickup(@PathVariable String id, @RequestBody Map<String, String> payload) {
        String otp = payload.get("otp");
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        ParcelRequest request = parcelRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        Route route = routeRepository.findById(request.getRouteId()).orElseThrow();

        if (!route.getTravellerId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Only the assigned carrier can verify pickup");
        }
        if (!"ACCEPTED".equals(request.getStatus())) {
            return ResponseEntity.badRequest().body("Parcel must be in ACCEPTED state before pickup verification");
        }
        if (otp == null || !otp.trim().equals(request.getPickupOtp())) {
            return ResponseEntity.badRequest().body("Invalid Pickup OTP. Please ask the sender for the correct OTP.");
        }

        request.setPickupVerified(true);
        request.setStatus("PICKED_UP");
        if (request.getDeliveryOtp() == null) {
            request.setDeliveryOtp(generateOtp());
        }
        request.setDeliveryVerified(false);

        return ResponseEntity.ok(parcelRequestRepository.save(request));
    }

    @PostMapping("/{id}/verify-delivery")
    public ResponseEntity<?> verifyDelivery(@PathVariable String id, @RequestBody Map<String, String> payload) {
        String otp = payload.get("otp");
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        ParcelRequest request = parcelRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        Route route = routeRepository.findById(request.getRouteId()).orElseThrow();

        if (!route.getTravellerId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Only the assigned carrier can verify delivery");
        }
        if (!"PICKED_UP".equals(request.getStatus()) || !request.isPickupVerified()) {
            return ResponseEntity.badRequest().body("Parcel must be picked up and verified before delivery");
        }
        if (otp == null || !otp.trim().equals(request.getDeliveryOtp())) {
            return ResponseEntity.badRequest().body("Invalid Delivery OTP. Please ask the recipient for the correct OTP.");
        }

        request.setDeliveryVerified(true);
        request.setStatus("DELIVERED");

        return ResponseEntity.ok(parcelRequestRepository.save(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRequest(@PathVariable String id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        ParcelRequest request = parcelRequestRepository.findById(id).orElseThrow();

        if (request.getSenderId().equals(user.getId())) {
            parcelRequestRepository.delete(request);
            return ResponseEntity.ok().build();
        }

        return ResponseEntity.status(403).body("Only sender can delete request");
    }
}
