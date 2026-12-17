package com.example.backend.dto;

import lombok.Data;

public class AuthDto {
    @Data
    public static class LoginRequest {
        private String email;
        private String password;
    }

    @Data
    public static class RegisterRequest {
        private String name;
        private String email;
        private String password;
        private String phone;
    }

    @Data
    public static class AuthResponse {
        private String token;
        private String email;
        private String name;
        private String id;
        private boolean profileComplete;
        
        public AuthResponse(String token, String id, String email, String name, boolean profileComplete) {
            this.token = token;
            this.id = id;
            this.email = email;
            this.name = name;
            this.profileComplete = profileComplete;
        }
    }
}
