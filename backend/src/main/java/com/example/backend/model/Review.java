package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Data
@Document(collection = "reviews")
public class Review {
    @Id
    private String id;
    private String reviewerId; // Who wrote the review
    private String reviewerName;
    private String targetUserId; // Who is being reviewed (Carrier or Sender)
    private String requestId; // Associated parcel request ID
    private int rating; // 1-5
    private String comment;
    private Date timestamp;
}
