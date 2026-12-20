package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

/**
 * Stores only non-sensitive identity verification metadata.
 * Never stores full Aadhaar numbers, raw XML files, ZIP files, or Share Codes.
 */
@Data
@Document(collection = "identity_verifications")
public class IdentityVerification {
    @Id
    private String id;

    @Indexed(unique = true)
    private String userId;

    private VerificationStatus status = VerificationStatus.NOT_VERIFIED;

    // "AADHAAR_OFFLINE_EKYC" or "ALT_GOVT_ID"
    private String method;

    // Masked last 4 digits only (e.g. "XXXX-XXXX-1234")
    private String maskedAadhaar;

    // One-way SHA-256 hash of UIDAI reference ID to prevent duplicate-account replay
    private String referenceIdHash;

    // Alternative government ID metadata (when method = ALT_GOVT_ID)
    private String altIdType;
    private String altIdFileName;

    // Consent tracking
    private boolean consentAccepted = false;
    private Date consentAcceptedAt;
    private String consentVersion;

    // Audit & status timestamps
    private Date verifiedAt;
    private Date updatedAt;
    private String failureReason;

    // Rate limiting (max attempts per rolling window)
    private int attemptCount = 0;
    private Date windowStartAt;
}
