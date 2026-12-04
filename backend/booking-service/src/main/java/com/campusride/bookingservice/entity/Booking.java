package com.campusride.bookingservice.entity;

import com.campusride.bookingservice.enums.BookingStatus;
import com.campusride.bookingservice.enums.PaymentStatus;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ride_id", nullable = false)
    private Long rideId;

    @Column(name = "passenger_id", nullable = false)
    private Long passengerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BookingStatus status;

    @Column(nullable = false)
    private Integer seats;

    @Column(name = "total_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalPrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 20)
    private PaymentStatus paymentStatus;

    @Column(name = "razorpay_order_id", unique = true, length = 100)
    private String razorpayOrderId;

    @Column(name = "razorpay_payment_id", unique = true, length = 100)
    private String razorpayPaymentId;

    @Column(name = "payment_verified_at")
    private LocalDateTime paymentVerifiedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (paymentStatus == null) {
            paymentStatus = PaymentStatus.NOT_STARTED;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public static Booking create(Long rideId, Long passengerId, Integer seats, BigDecimal totalPrice) {
        Booking booking = new Booking();
        booking.rideId = rideId;
        booking.passengerId = passengerId;
        booking.seats = seats;
        booking.totalPrice = totalPrice;
        booking.status = BookingStatus.PENDING;
        booking.paymentStatus = PaymentStatus.NOT_STARTED;
        return booking;
    }

    public void confirm() {
        this.status = BookingStatus.CONFIRMED;
    }

    public void cancel() {
        this.status = BookingStatus.CANCELLED;
    }

    public void reject() {
        this.status = BookingStatus.REJECTED;
    }

    public void complete() {
        this.status = BookingStatus.COMPLETED;
    }

    public void createPaymentOrder(String razorpayOrderId) {
        this.razorpayOrderId = razorpayOrderId;
        this.paymentStatus = PaymentStatus.ORDER_CREATED;
    }

    public void verifyPayment(String razorpayPaymentId) {
        this.razorpayPaymentId = razorpayPaymentId;
        this.paymentStatus = PaymentStatus.PAID;
        this.paymentVerifiedAt = LocalDateTime.now();
    }

    public void failPayment() {
        this.paymentStatus = PaymentStatus.FAILED;
    }

    public void cancelUnpaidPayment() {
        if (paymentStatus != PaymentStatus.PAID) {
            this.paymentStatus = PaymentStatus.CANCELLED;
        }
    }
}
