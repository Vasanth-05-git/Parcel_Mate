package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "parcel_requests")
public class ParcelRequest {
    @Id
    private String id;
    private String routeId;
    private String senderId;
    private String senderName;
    private String parcelDescription;
    private String status; // REQUESTED, ACCEPTED, DECLINED, CANCELLED, PICKED_UP, DELIVERED

    // Two-step OTP verification
    private String pickupOtp;
    private String deliveryOtp;
    private boolean pickupVerified = false;
    private boolean deliveryVerified = false;
}
