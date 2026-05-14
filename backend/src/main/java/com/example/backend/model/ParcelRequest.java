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
    private String status; // REQUESTED, ACCEPTED, REJECTED, PICKED_UP, DELIVERED
}
