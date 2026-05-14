package com.example.backend.repository;

import com.example.backend.model.ParcelRequest;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ParcelRequestRepository extends MongoRepository<ParcelRequest, String> {
    List<ParcelRequest> findBySenderId(String senderId);

    List<ParcelRequest> findByRouteId(String routeId);

    // Needed to find requests for a carrier (need to look up routes first usually,
    // or store carrierId on request for easy query)
    // For now, let's assume we filter by routeId or adds carrierId to request.
    // Optimization: Add carrierId to ParcelRequest to easily query "requests for
    // me".
    List<ParcelRequest> findByRouteIdIn(List<String> routeIds);
}
