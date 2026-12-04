package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.service.PaymentGateway;
import com.razorpay.RazorpayClient;
import com.razorpay.Utils;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class RazorpayPaymentGateway implements PaymentGateway {

    private final String keyId;
    private final String keySecret;

    public RazorpayPaymentGateway(
            @Value("${razorpay.key-id}") String keyId,
            @Value("${razorpay.key-secret}") String keySecret) {
        this.keyId = keyId;
        this.keySecret = keySecret;
    }

    @Override
    public RazorpayOrder createOrder(long amountInPaise, String receipt) {
        try {
            requireConfigured();
            JSONObject options = new JSONObject();
            options.put("amount", amountInPaise);
            options.put("currency", "INR");
            options.put("receipt", receipt);
            var order = new RazorpayClient(keyId, keySecret).orders.create(options);
            String orderId = order.get("id");
            Number orderAmount = order.get("amount");
            String orderCurrency = order.get("currency");
            return new RazorpayOrder(orderId, orderAmount.longValue(), orderCurrency);
        } catch (Exception exception) {
            log.error("Razorpay order creation failed: {}", exception.getClass().getSimpleName());
            throw new PaymentGatewayException("Unable to create payment order", exception);
        }
    }

    @Override
    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature) {
        try {
            requireConfigured();
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", orderId);
            attributes.put("razorpay_payment_id", paymentId);
            attributes.put("razorpay_signature", signature);
            return Utils.verifyPaymentSignature(attributes, keySecret);
        } catch (Exception exception) {
            log.warn("Razorpay signature verification failed: {}", exception.getClass().getSimpleName());
            return false;
        }
    }

    @Override
    public String publicKeyId() {
        requireConfigured();
        return keyId;
    }

    private void requireConfigured() {
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new PaymentGatewayException("Razorpay Test Mode credentials are not configured");
        }
        if (!keyId.startsWith("rzp_test_")) {
            throw new PaymentGatewayException("Only Razorpay Test Mode credentials are permitted");
        }
    }
}
