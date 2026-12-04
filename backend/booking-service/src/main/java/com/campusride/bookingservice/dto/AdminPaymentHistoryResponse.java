package com.campusride.bookingservice.dto;

import java.util.List;

public record AdminPaymentHistoryResponse(List<PaymentHistoryItem> content, int currentPage, int pageSize,
                                          long totalElements, int totalPages, PaymentHistorySummary summary) { }
