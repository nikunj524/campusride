package com.campusride.rideservice.service.impl;

import com.campusride.rideservice.client.UserServiceClient;
import com.campusride.rideservice.dto.CreateRideRequest;
import com.campusride.rideservice.dto.VehicleInfo;
import com.campusride.rideservice.entity.Ride;
import com.campusride.rideservice.enums.RideStatus;
import com.campusride.rideservice.enums.RideType;
import com.campusride.rideservice.enums.ReservationStatus;
import com.campusride.rideservice.repository.RideRepository;
import com.campusride.rideservice.repository.RideReservationRepository;
import com.campusride.rideservice.security.AuthenticatedUser;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class RideServiceImplSecurityTest {

    private final RideRepository rideRepository = mock(RideRepository.class);
    private final RideReservationRepository reservationRepository = mock(RideReservationRepository.class);
    private final UserServiceClient userServiceClient = mock(UserServiceClient.class);
    private final RideServiceImpl rideService = new RideServiceImpl(
            rideRepository, reservationRepository, userServiceClient);

    @Test
    void rejectsRideCreationForAnotherDriverId() {
        CreateRideRequest request = new CreateRideRequest(
                99L, RideType.OFFERING, "Source", "Destination", LocalDateTime.now().plusHours(1),
                2, BigDecimal.TEN, null
        );

        assertThrows(AccessDeniedException.class,
                () -> rideService.createRide(request, new AuthenticatedUser(42L, "driver@test", "DRIVER")));
        verifyNoInteractions(rideRepository);
    }

    @Test
    void rejectsAcceptanceForAnotherPassengerId() {
        assertThrows(AccessDeniedException.class,
                () -> rideService.acceptRide(7L, 99L, new AuthenticatedUser(42L, "student@test", "STUDENT")));
        verifyNoInteractions(rideRepository);
    }

    @Test
    void rejectsPrivateRideDetailsForNonParticipant() {
        Ride acceptedRide = Ride.builder()
                .id(7L)
                .driverId(10L)
                .passengerId(20L)
                .type(RideType.OFFERING)
                .source("Source")
                .destination("Destination")
                .departureTime(LocalDateTime.now().plusHours(1))
                .availableSeats(1)
                .pricePerSeat(BigDecimal.TEN)
                .status(RideStatus.ACCEPTED)
                .build();
        when(rideRepository.findById(7L)).thenReturn(Optional.of(acceptedRide));

        assertThrows(AccessDeniedException.class,
                () -> rideService.getRide(7L, new AuthenticatedUser(30L, "other@test", "STUDENT")));
    }

    @Test
    void allowsReservationPassengerToViewCancelledRideDetails() {
        Ride cancelledRide = Ride.builder()
                .id(7L)
                .driverId(10L)
                .type(RideType.OFFERING)
                .source("Source")
                .destination("Destination")
                .departureTime(LocalDateTime.now().plusHours(1))
                .availableSeats(0)
                .pricePerSeat(BigDecimal.TEN)
                .status(RideStatus.CANCELLED)
                .build();
        when(rideRepository.findById(7L)).thenReturn(Optional.of(cancelledRide));
        when(reservationRepository.existsByRideIdAndPassengerIdAndStatus(7L, 20L, ReservationStatus.ACTIVE))
                .thenReturn(true);

        assertDoesNotThrow(() -> rideService.getRide(7L, new AuthenticatedUser(20L, "student@test", "STUDENT")));
    }

    @Test
    void rejectsUnrelatedPassengerFromCancelledRideDetails() {
        Ride cancelledRide = Ride.builder()
                .id(7L)
                .driverId(10L)
                .type(RideType.OFFERING)
                .source("Source")
                .destination("Destination")
                .departureTime(LocalDateTime.now().plusHours(1))
                .availableSeats(0)
                .pricePerSeat(BigDecimal.TEN)
                .status(RideStatus.CANCELLED)
                .build();
        when(rideRepository.findById(7L)).thenReturn(Optional.of(cancelledRide));
        when(reservationRepository.existsByRideIdAndPassengerIdAndStatus(7L, 30L, ReservationStatus.ACTIVE))
                .thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> rideService.getRide(7L, new AuthenticatedUser(30L, "other@test", "STUDENT")));
    }

    @Test
    void bookingSummaryIsOnlyAvailableToTheBookingServiceIdentity() {
        Ride ride = Ride.builder().id(7L).driverId(10L).type(RideType.OFFERING)
                .source("Source").destination("Destination").departureTime(LocalDateTime.now().plusHours(1))
                .availableSeats(1).pricePerSeat(BigDecimal.TEN).status(RideStatus.PENDING).build();
        when(rideRepository.findById(7L)).thenReturn(Optional.of(ride));

        assertThrows(AccessDeniedException.class,
                () -> rideService.getBookingRideSummary(7L, new AuthenticatedUser(20L, "student@test", "STUDENT")));
        assertEquals("Source", rideService.getBookingRideSummary(7L,
                new AuthenticatedUser(0L, "booking-service", "BOOKING_SERVICE")).source());
    }

    @Test
    void bookingServiceSummaryIncludesOnlyTheBookedRideAndVehicleFields() {
        Ride ride = Ride.builder().id(7L).driverId(10L).type(RideType.OFFERING)
                .source("Source").destination("Destination").departureTime(LocalDateTime.now().plusHours(1))
                .availableSeats(3).pricePerSeat(BigDecimal.TEN).notes("Gate 2").status(RideStatus.PENDING).build();
        when(rideRepository.findById(7L)).thenReturn(Optional.of(ride));
        when(userServiceClient.getDriverVehicle(10L)).thenReturn(new VehicleInfo("KA-01", "CAR", "Model", "Blue", 4));

        var summary = rideService.getBookingRideSummary(7L,
                new AuthenticatedUser(0L, "booking-service", "BOOKING_SERVICE"));

        assertEquals(10L, summary.driverId());
        assertEquals("KA-01", summary.vehicleNumber());
        assertEquals("Gate 2", summary.notes());
    }
}
