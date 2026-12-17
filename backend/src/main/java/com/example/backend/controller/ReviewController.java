package com.example.backend.controller;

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

import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final RouteRepository routeRepository;
    private final ParcelRequestRepository parcelRequestRepository;

    public ReviewController(ReviewRepository reviewRepository, UserRepository userRepository,
            RouteRepository routeRepository, ParcelRequestRepository parcelRequestRepository) {
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.routeRepository = routeRepository;
        this.parcelRequestRepository = parcelRequestRepository;
    }

    @PostMapping
    public ResponseEntity<?> createReview(@RequestBody Review review) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        if (review.getRating() < 1 || review.getRating() > 5) {
            return ResponseEntity.badRequest().body("Rating must be between 1 and 5");
        }

        // Fallback: resolve targetUserId from requestId -> route -> travellerId if missing
        if ((review.getTargetUserId() == null || review.getTargetUserId().isBlank())
                && review.getRequestId() != null && !review.getRequestId().isBlank()) {
            ParcelRequest parcelRequest = parcelRequestRepository.findById(review.getRequestId()).orElse(null);
            if (parcelRequest != null) {
                Route route = routeRepository.findById(parcelRequest.getRouteId()).orElse(null);
                if (route != null) {
                    review.setTargetUserId(route.getTravellerId());
                }
            }
        }

        if (review.getTargetUserId() == null || review.getTargetUserId().isBlank()) {
            return ResponseEntity.badRequest().body("Target user ID is required");
        }

        if (review.getTargetUserId().equals(user.getId())) {
            return ResponseEntity.badRequest().body("You cannot review yourself");
        }

        if (review.getRequestId() != null && !review.getRequestId().isBlank()) {
            if (reviewRepository.findByRequestIdAndReviewerId(review.getRequestId(), user.getId()).isPresent()) {
                return ResponseEntity.badRequest().body("You have already reviewed this order");
            }
        }

        User targetUser = userRepository.findById(review.getTargetUserId()).orElse(null);
        if (targetUser == null) {
            return ResponseEntity.badRequest().body("Target user not found");
        }

        review.setReviewerId(user.getId());
        review.setReviewerName(user.getName());
        review.setTimestamp(new Date());
        Review savedReview = reviewRepository.save(review);

        // Recalculate User Rating accurately from all reviews
        List<Review> allReviews = reviewRepository.findByTargetUserId(targetUser.getId());
        int newCount = allReviews.size();
        double avg = allReviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
        double roundedAvg = Math.round(avg * 10.0) / 10.0;

        targetUser.setAverageRating(roundedAvg);
        targetUser.setReviewCount(newCount);
        userRepository.save(targetUser);

        // Reflect updated rating across all routes posted by this carrier
        List<Route> carrierRoutes = routeRepository.findByTravellerId(targetUser.getId());
        if (!carrierRoutes.isEmpty()) {
            for (Route r : carrierRoutes) {
                r.setTravellerRating(roundedAvg);
            }
            routeRepository.saveAll(carrierRoutes);
        }

        return ResponseEntity.ok(savedReview);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Review>> getUserReviews(@PathVariable String userId) {
        return ResponseEntity.ok(reviewRepository.findByTargetUserId(userId));
    }
}
