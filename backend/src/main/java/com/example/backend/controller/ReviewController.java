package com.example.backend.controller;

import com.example.backend.model.Review;
import com.example.backend.model.User;
import com.example.backend.repository.ReviewRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;

    public ReviewController(ReviewRepository reviewRepository, UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<Review> createReview(@RequestBody Review review) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();

        review.setReviewerId(user.getId());
        review.setReviewerName(user.getName());
        Review savedReview = reviewRepository.save(review);

        // Update User Rating
        User targetUser = userRepository.findById(review.getTargetUserId()).orElseThrow();
        double currentTotal = (targetUser.getAverageRating() == null ? 0.0 : targetUser.getAverageRating()) *
                (targetUser.getReviewCount() == null ? 0 : targetUser.getReviewCount());
        int newCount = (targetUser.getReviewCount() == null ? 0 : targetUser.getReviewCount()) + 1;
        double newAverage = (currentTotal + review.getRating()) / newCount;

        targetUser.setAverageRating(newAverage);
        targetUser.setReviewCount(newCount);
        userRepository.save(targetUser);

        return ResponseEntity.ok(savedReview);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Review>> getUserReviews(@PathVariable String userId) {
        return ResponseEntity.ok(reviewRepository.findByTargetUserId(userId));
    }
}
