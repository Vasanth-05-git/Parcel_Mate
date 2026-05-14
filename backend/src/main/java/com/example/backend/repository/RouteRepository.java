package com.example.backend.repository;

import com.example.backend.model.Route;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Date;
import java.util.List;

public interface RouteRepository extends MongoRepository<Route, String> {
    List<Route> findByTravellerId(String travellerId);

    List<Route> findByOriginCityIgnoreCaseAndDestinationCityIgnoreCaseAndTravelDateGreaterThanEqual(
            String originCity, String destinationCity, Date travelDate);
}
