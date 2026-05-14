package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "identity_verifications")
public class IdentityVerification {
    @Id
    private String id;
    private String userId;
    private String aadhaarNumber; // Masked in real app
    private String idProofUrl; // Dummy URL for now
    private boolean verified;
}
