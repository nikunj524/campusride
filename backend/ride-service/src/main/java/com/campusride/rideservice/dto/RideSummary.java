package com.campusride.rideservice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Restricted service-to-service representation for verified booking relationships. */
public record RideSummary(Long rideId, Long driverId, String source, String destination,
                          LocalDateTime departureTime, String rideStatus, BigDecimal pricePerSeat,
                          Integer availableSeats, String notes, String vehicleNumber, String vehicleType,
                          String vehicleModel, String vehicleColor, Integer totalVehicleSeats) { }
