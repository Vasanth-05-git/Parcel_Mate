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
    private String origin;
    private String destination;
    private String travelDate;
}
