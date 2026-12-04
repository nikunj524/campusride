package com.campusride.userservice.service.impl;

import com.campusride.userservice.security.AuthenticatedUser;
import com.campusride.userservice.service.BookingRelationshipService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

@Service
public class BookingRelationshipServiceImpl implements BookingRelationshipService {
    private final RestTemplate restTemplate;
    private final String bookingServiceUrl;
    private final String rideServiceUrl;
    private final HttpServletRequest request;

    public BookingRelationshipServiceImpl(RestTemplate restTemplate,
                                          @Value("${booking.service.url:http://localhost:8084}") String bookingServiceUrl,
                                          @Value("${ride.service.url:http://localhost:8083}") String rideServiceUrl,
                                          HttpServletRequest request) {
        this.restTemplate = restTemplate;
        this.bookingServiceUrl = bookingServiceUrl;
        this.rideServiceUrl = rideServiceUrl;
        this.request = request;
    }

    @Override
    @SuppressWarnings("unchecked")
    public void requirePermittedCounterparty(Long bookingId, Long profileUserId, AuthenticatedUser currentUser) {
        requirePermittedCounterparty(bookingId, profileUserId, currentUser, true);
    }

    @Override
    @SuppressWarnings("unchecked")
    public void requirePermittedPaymentHistoryCounterparty(Long bookingId, Long profileUserId, AuthenticatedUser currentUser) {
        requirePermittedCounterparty(bookingId, profileUserId, currentUser, false);
    }

    @SuppressWarnings("unchecked")
    private void requirePermittedCounterparty(Long bookingId, Long profileUserId, AuthenticatedUser currentUser,
                                               boolean requireActiveBooking) {
        if ("ADMIN".equals(currentUser.role())) return;
        HttpHeaders headers = new HttpHeaders();
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization != null) headers.set(HttpHeaders.AUTHORIZATION, authorization);
        HttpEntity<Void> entity = new HttpEntity<>(headers);
        Map<String, Object> booking = restTemplate.exchange(
                bookingServiceUrl + "/api/bookings/" + bookingId, org.springframework.http.HttpMethod.GET, entity, Map.class).getBody();
        if (booking == null || !(booking.get("rideId") instanceof Number rideId)
                || !(booking.get("passengerId") instanceof Number passengerId)) {
            throw new AccessDeniedException("Booking relationship could not be verified");
        }
        Object bookingStatus = booking.get("status");
        if (requireActiveBooking && !"PENDING".equals(bookingStatus) && !"CONFIRMED".equals(bookingStatus)) {
            throw new AccessDeniedException("You do not have access to this profile");
        }
        Map<String, Object> ride = restTemplate.exchange(
                rideServiceUrl + "/api/rides/" + rideId.longValue(), org.springframework.http.HttpMethod.GET, entity, Map.class).getBody();
        if (ride == null || !(ride.get("driverId") instanceof Number driverId)) {
            throw new AccessDeniedException("Ride relationship could not be verified");
        }

        boolean driverViewingPassenger = "DRIVER".equals(currentUser.role())
                && driverId.longValue() == currentUser.userId()
                && passengerId.longValue() == profileUserId;
        boolean passengerViewingDriver = ("STUDENT".equals(currentUser.role()) || "DRIVER".equals(currentUser.role()))
                && passengerId.longValue() == currentUser.userId()
                && driverId.longValue() == profileUserId;
        if (!driverViewingPassenger && !passengerViewingDriver) {
            throw new AccessDeniedException("You do not have access to this profile");
        }
    }
}
