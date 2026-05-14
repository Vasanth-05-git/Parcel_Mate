package com.example.backend.controller;

import com.example.backend.dto.LocationDTO;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class LocationController {

    private final SimpMessagingTemplate messagingTemplate;

    public LocationController(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/update-location")
    public void updateLocation(@Payload LocationDTO locationDTO) {
        // Broadcast to a specific topic for each request
        // Sender will subscribe to /topic/location/{requestId}
        String destination = "/topic/location/" + locationDTO.getRequestId();
        messagingTemplate.convertAndSend(destination, locationDTO);
        System.out.println("Location updated for request " + locationDTO.getRequestId() + ": "
                + locationDTO.getLatitude() + ", " + locationDTO.getLongitude());
    }
}
