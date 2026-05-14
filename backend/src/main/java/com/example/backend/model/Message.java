package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Data
@Document(collection = "messages")
public class Message {
    @Id
    private String id;
    private String requestId; // Links to a specific ParcelRequest
    private String senderId; // User ID of who sent it
    private String senderName;
    private String content;
    private Date timestamp;
}
