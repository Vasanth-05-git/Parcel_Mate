package com.example.backend.controller;

import com.example.backend.model.ParcelRequest;
import com.example.backend.model.Route;
import com.example.backend.model.User;
import com.example.backend.repository.ParcelRequestRepository;
import com.example.backend.repository.RouteRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/requests")
public class ParcelController {

    private final ParcelRequestRepository parcelRequestRepository;
    private final RouteRepository routeRepository;
    private final UserRepository userRepository;

    public ParcelController(ParcelRequestRepository parcelRequestRepository, RouteRepository routeRepository,
            UserRepository userRepository) {
        this.parcelRequestRepository = parcelRequestRepository;
        this.routeRepository = routeRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody ParcelRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        if (!routeRepository.existsById(request.getRouteId())) {
            return ResponseEntity.badRequest().body("Route not found");
        }

        request.setSenderId(user.getId());
        request.setSenderName(user.getName());
        request.setStatus("REQUESTED");

        return ResponseEntity.ok(parcelRequestRepository.save(request));
    }

    @GetMapping("/sent")
    public ResponseEntity<List<ParcelRequest>> getSentRequests() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        return ResponseEntity.ok(parcelRequestRepository.findBySenderId(user.getId()));
    }

    @GetMapping("/received")
    public ResponseEntity<List<ParcelRequest>> getReceivedRequests() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        // 1. Find all routes by this user
        List<Route> myRoutes = routeRepository.findByTravellerId(user.getId());
        List<String> routeIds = myRoutes.stream().map(route -> route.getId()).collect(Collectors.toList());

        System.out.println("User: " + user.getEmail() + " has " + myRoutes.size() + " routes.");
        System.out.println("Route IDs: " + routeIds);

        // 2. Find requests for those routes
        if (routeIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }
        List<ParcelRequest> requests = parcelRequestRepository.findByRouteIdIn(routeIds);
        System.out.println("Found " + requests.size() + " requests for these routes.");

        return ResponseEntity.ok(requests);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable String id, @RequestBody String status) {
        // Status passed as raw string or JSON body? using generic body for simplicity,
        // check if just string
        // Actually better to have a wrapper DTO or use map. "status" might come as
        // "ACCEPTED"

        // MVP: Accept raw string but handle JSON quotes if needed or just simple object
        // Let's assume input is simple string for now or map?
        // Safest: @RequestBody Map<String, String> payload

        return ResponseEntity.badRequest().body("Use JSON object { \"status\": \"NEW_STATUS\" }");
    }

    @PutMapping("/{id}/update-status")
    public ResponseEntity<?> updateStatusJson(@PathVariable String id,
            @RequestBody java.util.Map<String, String> payload) {
        String newStatus = payload.get("status");
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        ParcelRequest request = parcelRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        Route route = routeRepository.findById(request.getRouteId()).orElseThrow();

        // Authorization Logic
        // Carrier can: ACCEPT, DECLINE, PICKED_UP, DELIVERED
        // Sender can: CANCEL (only if not yet delivered?)

        boolean isCarrier = route.getTravellerId().equals(user.getId());
        boolean isSender = request.getSenderId().equals(user.getId());

        if (isCarrier) {
            // Carrier actions
            if (List.of("ACCEPTED", "DECLINED", "PICKED_UP", "DELIVERED").contains(newStatus)) {
                request.setStatus(newStatus);
            } else {
                return ResponseEntity.badRequest().body("Invalid status for Carrier");
            }
        } else if (isSender) {
            // Sender actions
            if ("CANCELLED".equals(newStatus)) {
                if ("DELIVERED".equals(request.getStatus())) {
                    return ResponseEntity.badRequest().body("Cannot cancel delivered request");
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

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRequest(@PathVariable String id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        ParcelRequest request = parcelRequestRepository.findById(id).orElseThrow();

        // Only Sender can delete? Or Carrier too?
        // Usually deletion implies removing record.
        // Let's say only Sender can delete if status is 'REQUESTED' or 'CANCELLED' or
        // 'DECLINED'
        // If accepted/active, maybe restricting delete.

        if (request.getSenderId().equals(user.getId())) {
            parcelRequestRepository.delete(request);
            return ResponseEntity.ok().build();
        }

        return ResponseEntity.status(403).body("Only sender can delete request");
    }
}
