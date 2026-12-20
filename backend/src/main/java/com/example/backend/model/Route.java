package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Data
@Document(collection = "routes")
public class Route {
    @Id
    private String id;
    private String travellerId; // User ID of the carrier
    private String travellerName;
    private Double travellerRating; // Snapshot of rating at time of posting (or updated)
    private String originCity;
    private String destinationCity;
    private Date travelDate;
    private String travelTime; // e.g. "09:30"
    private String vehicleType;
    private String capacity; // small, medium, large
    private String status; // OPEN, FULL, COMPLETED
}
