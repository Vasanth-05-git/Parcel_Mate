package com.example.backend.repository;

import com.example.backend.model.IdentityVerification;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface IdentityVerificationRepository extends MongoRepository<IdentityVerification, String> {
    Optional<IdentityVerification> findFirstByUserId(String userId);
    Optional<IdentityVerification> findFirstByReferenceIdHash(String referenceIdHash);
}
