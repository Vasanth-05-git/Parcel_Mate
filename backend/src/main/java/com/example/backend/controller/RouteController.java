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

import java.util.Date;
import java.util.List;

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
    public ResponseEntity<Route> createRoute(@RequestBody Route route) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        User user = userRepository.findByEmail(email).orElseThrow();

        route.setTravellerId(user.getId());
        route.setTravellerName(user.getName());
        route.setTravellerRating(user.getAverageRating());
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
        // Simple search logic, production would handle date ranges better
        List<Route> routes = routeRepository
                .findByOriginCityIgnoreCaseAndDestinationCityIgnoreCaseAndTravelDateGreaterThanEqual(
                        from, to, searchDate);
        return ResponseEntity.ok(routes);
    }
}
