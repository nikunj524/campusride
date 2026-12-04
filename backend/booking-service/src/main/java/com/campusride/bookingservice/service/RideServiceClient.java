package com.campusride.bookingservice.service;

import com.campusride.bookingservice.dto.RideResponse;
import com.campusride.bookingservice.dto.RideSummary;
import java.util.List;

public interface RideServiceClient {

    RideResponse getRideById(Long rideId);

    RideSummary getRideSummary(Long rideId);

    List<RideResponse> getDriverRides(Long driverId);

    void confirmBookingReservation(Long rideId, Long bookingId, Long passengerId, Integer seats);

    void reserveBookingSeats(Long rideId, Long bookingId, Long passengerId, Integer seats);

    void releaseBookingSeats(Long rideId, Long bookingId);
}
