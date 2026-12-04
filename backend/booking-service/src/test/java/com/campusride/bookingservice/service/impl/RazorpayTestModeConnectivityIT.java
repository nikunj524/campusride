package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.service.PaymentGateway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Explicit, manual Test Mode connectivity check. It is named *IT so the normal
 * unit-test suite does not create a provider-side Test Mode order.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
class RazorpayTestModeConnectivityIT {

    @Autowired
    private PaymentGateway paymentGateway;

    @Test
    void createsATestModeOrderWithTheConfiguredBackendCredentials() {
        try {
            PaymentGateway.RazorpayOrder order = paymentGateway.createOrder(
                    100, "connectivity_" + System.currentTimeMillis());
            assertTrue(order.id().startsWith("order_"));
            assertTrue(order.amount() == 100 && "INR".equals(order.currency()));
        } catch (Exception exception) {
            throw new AssertionError("Razorpay Test Mode order creation failed: "
                    + exception.getClass().getSimpleName());
        }
    }
}
