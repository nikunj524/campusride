package com.campusride.userservice.service;

import com.campusride.userservice.security.AuthenticatedUser;

public interface BookingRelationshipService {
    void requirePermittedCounterparty(Long bookingId, Long profileUserId, AuthenticatedUser currentUser);

    void requirePermittedPaymentHistoryCounterparty(Long bookingId, Long profileUserId, AuthenticatedUser currentUser);
}
