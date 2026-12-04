package com.campusride.bookingservice.dto;

import com.campusride.bookingservice.enums.PaymentStatus;

import java.time.LocalDateTime;

public record PaymentStatusResponse(Long bookingId, PaymentStatus paymentStatus, LocalDateTime verifiedAt) {
}
