package com.example.backend.repository;

import com.example.backend.model.RegistrationOtp;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface RegistrationOtpRepository extends MongoRepository<RegistrationOtp, String> {
    Optional<RegistrationOtp> findByEmailAndPhone(String email, String phone);
    void deleteByEmail(String email);
}
