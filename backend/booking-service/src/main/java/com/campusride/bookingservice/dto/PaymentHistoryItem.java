package com.campusride.bookingservice.dto;

import com.campusride.bookingservice.enums.BookingStatus;
import com.campusride.bookingservice.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentHistoryItem(Long bookingId, Long rideId, String source, String destination,
                                 LocalDateTime departureTime, Integer seats, BigDecimal amount,
                                 BookingStatus bookingStatus, PaymentStatus paymentStatus,
                                 LocalDateTime paymentVerifiedAt, LocalDateTime bookingCreatedAt,
                                 String studentName, String driverName, String paymentId) { }
