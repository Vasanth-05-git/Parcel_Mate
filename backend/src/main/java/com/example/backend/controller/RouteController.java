package com.example.backend.controller;

import com.example.backend.model.Route;
import com.example.backend.model.User;
import com.example.backend.repository.RouteRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private final RouteRepository routeRepository;
    private final UserRepository userRepository;

    public RouteController(RouteRepository routeRepository, UserRepository userRepository) {
        this.routeRepository = routeRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<?> createRoute(@RequestBody Route route) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        User user = userRepository.findByEmail(email).orElseThrow();

        if (!user.isProfileComplete()) {
            return ResponseEntity.status(403).body(Map.of(
                    "message", "Please complete your profile and upload government ID proof before carrying parcels.",
                    "profileIncomplete", true));
        }

        route.setTravellerId(user.getId());
        route.setTravellerName(user.getName());
        route.setTravellerRating(user.getAverageRating() != null ? user.getAverageRating() : 0.0);
        route.setStatus("OPEN");

        Route savedRoute = routeRepository.save(route);
        return ResponseEntity.ok(savedRoute);
    }

    @GetMapping("/my")
    public ResponseEntity<List<Route>> getMyRoutes() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        User user = userRepository.findByEmail(email).orElseThrow();

        return ResponseEntity.ok(routeRepository.findByTravellerId(user.getId()));
    }

    @GetMapping("/search")
    public ResponseEntity<List<Route>> searchRoutes(
            @RequestParam String from,
            @RequestParam String to,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) Date date) {

        Date searchDate = date != null ? date : new Date();
        List<Route> routes = routeRepository
                .findByOriginCityIgnoreCaseAndDestinationCityIgnoreCaseAndTravelDateGreaterThanEqual(
                        from, to, searchDate);

        // Sync latest carrier rating and sort higher-rated carriers first
        List<String> travellerIds = routes.stream().map(Route::getTravellerId).distinct().collect(Collectors.toList());
        Map<String, Double> ratingMap = userRepository.findAllById(travellerIds).stream()
                .collect(Collectors.toMap(
                        User::getId,
                        u -> u.getAverageRating() != null ? u.getAverageRating() : 0.0,
                        (a, b) -> a));

        for (Route r : routes) {
            r.setTravellerRating(ratingMap.getOrDefault(r.getTravellerId(),
                    r.getTravellerRating() != null ? r.getTravellerRating() : 0.0));
        }

        routes.sort(Comparator.comparing(
                (Route r) -> r.getTravellerRating() != null ? r.getTravellerRating() : 0.0).reversed());

        return ResponseEntity.ok(routes);
    }
}
