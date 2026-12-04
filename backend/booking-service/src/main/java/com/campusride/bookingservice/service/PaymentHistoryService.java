package com.campusride.bookingservice.service;

import com.campusride.bookingservice.dto.AdminPaymentHistoryResponse;
import com.campusride.bookingservice.dto.PaymentHistoryItem;
import com.campusride.bookingservice.enums.PaymentStatus;
import com.campusride.bookingservice.security.AuthenticatedUser;
import java.util.List;

public interface PaymentHistoryService {
    List<PaymentHistoryItem> studentPayments(AuthenticatedUser user);
    List<PaymentHistoryItem> driverPayments(AuthenticatedUser user);
    AdminPaymentHistoryResponse adminPayments(AuthenticatedUser user, PaymentStatus status, int page, int size);
}
