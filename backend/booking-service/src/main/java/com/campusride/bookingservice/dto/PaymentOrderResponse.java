package com.campusride.bookingservice.dto;

public record PaymentOrderResponse(
        Long bookingId,
        String keyId,
        String orderId,
        long amount,
        String currency
) {
}
