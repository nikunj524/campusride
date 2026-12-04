package com.campusride.userservice.service.impl;

import com.campusride.userservice.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BookingRelationshipServiceImplTest {

    private final RestTemplate restTemplate = mock(RestTemplate.class);
    private final HttpServletRequest request = mock(HttpServletRequest.class);
    private final BookingRelationshipServiceImpl service = new BookingRelationshipServiceImpl(
            restTemplate, "http://booking-service", "http://ride-service", request);

    @Test
    void permitsDriverToReadCompletedBookingPassengersDisplayNameForOwnRide() {
        stubBooking(55L, 101L, 20L, "COMPLETED");
        stubRide(101L, 10L);

        assertDoesNotThrow(() -> service.requirePermittedPaymentHistoryCounterparty(
                55L, 20L, new AuthenticatedUser(10L, "driver@test", "DRIVER")));
    }

    @Test
    void rejectsDriverTryingToReadPassengersDisplayNameForAnotherDriversRide() {
        stubBooking(55L, 101L, 20L, "COMPLETED");
        stubRide(101L, 11L);

        assertThrows(AccessDeniedException.class, () -> service.requirePermittedPaymentHistoryCounterparty(
                55L, 20L, new AuthenticatedUser(10L, "driver@test", "DRIVER")));
    }

    @Test
    void keepsContactSharingRestrictedToActiveBookings() {
        stubBooking(55L, 101L, 20L, "COMPLETED");

        assertThrows(AccessDeniedException.class, () -> service.requirePermittedCounterparty(
                55L, 20L, new AuthenticatedUser(10L, "driver@test", "DRIVER")));
        verify(restTemplate, never()).exchange(eq("http://ride-service/api/rides/101"), eq(HttpMethod.GET),
                any(HttpEntity.class), eq(Map.class));
    }

    @SuppressWarnings({"rawtypes", "unchecked"})
    private void stubBooking(Long bookingId, Long rideId, Long passengerId, String status) {
        when(restTemplate.exchange(eq("http://booking-service/api/bookings/" + bookingId), eq(HttpMethod.GET),
                any(HttpEntity.class), eq(Map.class)))
                .thenReturn(ResponseEntity.ok(Map.of("rideId", rideId, "passengerId", passengerId, "status", status)));
    }

    @SuppressWarnings({"rawtypes", "unchecked"})
    private void stubRide(Long rideId, Long driverId) {
        when(restTemplate.exchange(eq("http://ride-service/api/rides/" + rideId), eq(HttpMethod.GET),
                any(HttpEntity.class), eq(Map.class)))
                .thenReturn(ResponseEntity.ok(Map.of("driverId", driverId)));
    }
}
