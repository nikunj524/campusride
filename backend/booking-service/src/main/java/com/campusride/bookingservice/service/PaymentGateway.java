package com.campusride.bookingservice.service;

public interface PaymentGateway {

    RazorpayOrder createOrder(long amountInPaise, String receipt);

    boolean verifyPaymentSignature(String orderId, String paymentId, String signature);

    String publicKeyId();

    record RazorpayOrder(String id, long amount, String currency) {
    }
}
