package com.campusride.bookingservice.dto;

import java.math.BigDecimal;

public record PaymentHistorySummary(long totalPaymentRecords, long totalSuccessfulPayments,
                                    BigDecimal totalSuccessfulAmount, long pendingPayments,
                                    long failedPayments, long cancelledPayments) { }
