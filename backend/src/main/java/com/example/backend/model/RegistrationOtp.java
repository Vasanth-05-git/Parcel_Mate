package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Data
@Document(collection = "registration_otps")
public class RegistrationOtp {
    @Id
    private String id;
    private String email;
    private String phone;
    private String emailOtp;
    private String phoneOtp;
    private boolean emailVerified = false;
    private boolean phoneVerified = false;
    private Date expiresAt;
}
