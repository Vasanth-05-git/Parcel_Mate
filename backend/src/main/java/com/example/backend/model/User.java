package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Data
@Document(collection = "users")
public class User {
    @Id
    private String id;
    private String name;
    private String email;
    private String password;
    private String phone;
    private List<String> roles; // "SENDER", "CARRIER"

    private Double averageRating = 0.0;
    private Integer reviewCount = 0;

    // Extended Profile & KYC fields
    private String firstName;
    private String lastName;
    private String gender; // "Male" or "Female"
    private String profilePhoto; // Base64 data URL or URL
    private String aadhaarNumber;
    private String idProofUrl; // Base64 data URL or stored file reference
    private String idProofFileName;
    private boolean idVerified = false;
    private boolean emailVerified = false;
    private boolean phoneVerified = false;

    public boolean isProfileComplete() {
        boolean hasName = (firstName != null && !firstName.isBlank()) || (name != null && !name.isBlank());
        return hasName
                && gender != null && !gender.isBlank()
                && phone != null && !phone.isBlank()
                && aadhaarNumber != null && !aadhaarNumber.isBlank()
                && profilePhoto != null && !profilePhoto.isBlank()
                && idProofUrl != null && !idProofUrl.isBlank();
    }
}
