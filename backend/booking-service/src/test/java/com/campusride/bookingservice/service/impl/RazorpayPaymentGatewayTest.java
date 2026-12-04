package com.campusride.bookingservice.service.impl;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class RazorpayPaymentGatewayTest {

    @Test
    void exposesOnlyATestModePublicKey() {
        RazorpayPaymentGateway gateway = new RazorpayPaymentGateway("rzp_test_public", "test-secret");

        assertEquals("rzp_test_public", gateway.publicKeyId());
    }

    @Test
    void rejectsLiveModeCredentialsBeforeAnyPaymentOperation() {
        RazorpayPaymentGateway gateway = new RazorpayPaymentGateway("rzp_live_public", "test-secret");

        assertThrows(PaymentGatewayException.class, gateway::publicKeyId);
    }
}
