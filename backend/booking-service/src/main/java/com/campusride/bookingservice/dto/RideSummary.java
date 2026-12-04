package com.campusride.bookingservice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** The only ride fields needed when rendering a booking or payment history. */
public record RideSummary(Long rideId, Long driverId, String source, String destination,
                          LocalDateTime departureTime, String rideStatus, BigDecimal pricePerSeat,
                          Integer availableSeats, String notes, String vehicleNumber, String vehicleType,
                          String vehicleModel, String vehicleColor, Integer totalVehicleSeats) { }
