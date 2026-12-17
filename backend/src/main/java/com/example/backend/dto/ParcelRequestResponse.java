package com.example.backend.dto;

import lombok.Data;

@Data
public class ParcelRequestResponse {
    private String id;
    private String routeId;
    private String parcelDescription;
    private String status;

    private String senderId;
    private String senderName;

    // Route/Traveller details
    private String travellerId;
    private String travellerName;
    private Double travellerRating;
    private String origin;
    private String destination;
    private String travelDate;

    // Two-step OTP verification
    private String pickupOtp;
    private String deliveryOtp;
    private boolean pickupVerified;
    private boolean deliveryVerified;

    // Review status
    private Integer ratingGiven;
}
