package com.example.backend.repository;

import com.example.backend.model.Review;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends MongoRepository<Review, String> {
    List<Review> findByTargetUserId(String targetUserId);
    Optional<Review> findByRequestIdAndReviewerId(String requestId, String reviewerId);
    List<Review> findByRequestIdIn(List<String> requestIds);
}
