package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.PaymentVerificationRequest;
import com.campusride.bookingservice.entity.Booking;
import com.campusride.bookingservice.enums.BookingStatus;
import com.campusride.bookingservice.enums.PaymentStatus;
import com.campusride.bookingservice.exception.InvalidBookingOperationException;
import com.campusride.bookingservice.repository.BookingRepository;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.PaymentGateway;
import com.campusride.bookingservice.service.RideServiceClient;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BookingPaymentServiceTest {

    private final BookingRepository bookings = mock(BookingRepository.class);
    private final PaymentGateway payments = mock(PaymentGateway.class);
    private final BookingServiceImpl service = new BookingServiceImpl(bookings, mock(RideServiceClient.class), payments);
    private final AuthenticatedUser passenger = new AuthenticatedUser(20L, "student@test", "STUDENT");

    @Test
    void createsAnIdempotentOrderFromPersistedTotalInPaise() throws Exception {
        Booking booking = confirmedBooking();
        when(bookings.findByIdForPaymentUpdate(1L)).thenReturn(Optional.of(booking));
        when(payments.createOrder(12550L, "booking_1"))
                .thenReturn(new PaymentGateway.RazorpayOrder("order_test_1", 12550L, "INR"));
        when(payments.publicKeyId()).thenReturn("rzp_test_public");

        var first = service.createPaymentOrder(1L, passenger);
        var retry = service.createPaymentOrder(1L, passenger);

        assertEquals(12550L, first.amount());
        assertEquals("order_test_1", retry.orderId());
        assertEquals(PaymentStatus.ORDER_CREATED, booking.getPaymentStatus());
        verify(payments).createOrder(12550L, "booking_1");
    }

    @Test
    void rejectsPaymentOrderForAnotherPassengerOrNonConfirmedBooking() throws Exception {
        Booking booking = confirmedBooking();
        when(bookings.findByIdForPaymentUpdate(1L)).thenReturn(Optional.of(booking));
        assertThrows(AccessDeniedException.class,
                () -> service.createPaymentOrder(1L, new AuthenticatedUser(99L, "other@test", "STUDENT")));

        Booking pending = booking(BigDecimal.TEN);
        when(bookings.findByIdForPaymentUpdate(2L)).thenReturn(Optional.of(pending));
        assertThrows(InvalidBookingOperationException.class, () -> service.createPaymentOrder(2L, passenger));

        Booking rejected = booking(BigDecimal.TEN);
        rejected.reject();
        when(bookings.findByIdForPaymentUpdate(3L)).thenReturn(Optional.of(rejected));
        assertThrows(InvalidBookingOperationException.class, () -> service.createPaymentOrder(3L, passenger));
        verify(payments, never()).createOrder(any(Long.class), any(String.class));
    }

    @Test
    void verifiesOnceAndRejectsInvalidSignatures() throws Exception {
        Booking booking = confirmedBooking();
        booking.createPaymentOrder("order_test_1");
        when(bookings.findByIdForPaymentUpdate(1L)).thenReturn(Optional.of(booking));
        when(payments.verifyPaymentSignature("order_test_1", "pay_test_1", "valid")).thenReturn(true);

        var verified = service.verifyPayment(1L,
                new PaymentVerificationRequest("order_test_1", "pay_test_1", "valid"), passenger);
        var replay = service.verifyPayment(1L,
                new PaymentVerificationRequest("order_test_1", "pay_test_1", "different-signature"), passenger);

        assertEquals(PaymentStatus.PAID, verified.getPaymentStatus());
        assertEquals(PaymentStatus.PAID, replay.getPaymentStatus());
        verify(payments).verifyPaymentSignature("order_test_1", "pay_test_1", "valid");

        Booking invalid = confirmedBooking();
        invalid.createPaymentOrder("order_test_2");
        when(bookings.findByIdForPaymentUpdate(2L)).thenReturn(Optional.of(invalid));
        when(payments.verifyPaymentSignature("order_test_2", "pay_test_2", "invalid")).thenReturn(false);
        assertThrows(InvalidBookingOperationException.class, () -> service.verifyPayment(2L,
                new PaymentVerificationRequest("order_test_2", "pay_test_2", "invalid"), passenger));
        assertEquals(PaymentStatus.FAILED, invalid.getPaymentStatus());
    }

    private Booking confirmedBooking() throws Exception {
        Booking booking = booking(BigDecimal.valueOf(125.50));
        booking.confirm();
        return booking;
    }

    private Booking booking(BigDecimal total) throws Exception {
        Booking booking = Booking.create(7L, 20L, 1, total);
        Field id = Booking.class.getDeclaredField("id");
        id.setAccessible(true);
        id.set(booking, 1L);
        return booking;
    }
}
