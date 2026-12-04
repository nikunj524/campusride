package com.campusride.bookingservice.controller;

import com.campusride.bookingservice.dto.BookingRequest;
import com.campusride.bookingservice.dto.BookingResponse;
import com.campusride.bookingservice.dto.BookingUpdateRequest;
import com.campusride.bookingservice.dto.PaymentOrderResponse;
import com.campusride.bookingservice.dto.PaymentStatusResponse;
import com.campusride.bookingservice.dto.PaymentVerificationRequest;
import com.campusride.bookingservice.dto.RideSummary;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@Slf4j
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody BookingRequest request, Authentication authentication) {
        log.info("Received request to create booking for ride: {}", request.getRideId());
        BookingResponse response = bookingService.createBooking(request, currentUser(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingResponse> getBookingById(@PathVariable Long id, Authentication authentication) {
        log.info("Fetching booking with ID: {}", id);
        BookingResponse response = bookingService.getBookingById(id, currentUser(authentication));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/ride-summary")
    public ResponseEntity<RideSummary> getRideSummaryForStudent(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(bookingService.getRideSummaryForStudent(id, currentUser(authentication)));
    }

    @GetMapping("/passenger/{passengerId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByPassenger(@PathVariable Long passengerId, Authentication authentication) {
        log.info("Fetching bookings for passenger: {}", passengerId);
        List<BookingResponse> bookings = bookingService.getBookingsByPassengerId(passengerId, currentUser(authentication));
        return ResponseEntity.ok(bookings);
    }

    @GetMapping("/ride/{rideId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByRide(@PathVariable Long rideId, Authentication authentication) {
        log.info("Fetching bookings for ride: {}", rideId);
        List<BookingResponse> bookings = bookingService.getBookingsByRideId(rideId, currentUser(authentication));
        return ResponseEntity.ok(bookings);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<BookingResponse> updateBookingStatus(
            @PathVariable Long id,
            @Valid @RequestBody BookingUpdateRequest request,
            Authentication authentication) {
        log.info("Updating booking {} status to: {}", id, request.getStatus());
        BookingResponse response = bookingService.updateBookingStatus(id, request.getStatus(), currentUser(authentication));
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<BookingResponse> cancelBooking(@PathVariable Long id, Authentication authentication) {
        log.info("Cancelling booking with ID: {}", id);
        BookingResponse response = bookingService.cancelBooking(id, currentUser(authentication));
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/payment-order")
    public ResponseEntity<PaymentOrderResponse> createPaymentOrder(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(bookingService.createPaymentOrder(id, currentUser(authentication)));
    }

    @PostMapping("/{id}/payments/verify")
    public ResponseEntity<BookingResponse> verifyPayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentVerificationRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(bookingService.verifyPayment(id, request, currentUser(authentication)));
    }

    @GetMapping("/{id}/payment")
    public ResponseEntity<PaymentStatusResponse> getPaymentStatus(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(bookingService.getPaymentStatus(id, currentUser(authentication)));
    }

    private AuthenticatedUser currentUser(Authentication authentication) {
        return (AuthenticatedUser) authentication.getPrincipal();
    }
}
