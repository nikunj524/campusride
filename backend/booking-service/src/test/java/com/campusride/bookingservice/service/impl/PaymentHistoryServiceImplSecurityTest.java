package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.RideResponse;
import com.campusride.bookingservice.dto.RideSummary;
import com.campusride.bookingservice.entity.Booking;
import com.campusride.bookingservice.repository.BookingRepository;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.RideServiceClient;
import com.campusride.bookingservice.service.UserDisplayNameClient;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class PaymentHistoryServiceImplSecurityTest {

    private final BookingRepository bookings = mock(BookingRepository.class);
    private final RideServiceClient rides = mock(RideServiceClient.class);
    private final UserDisplayNameClient users = mock(UserDisplayNameClient.class);
    private final PaymentHistoryServiceImpl service = new PaymentHistoryServiceImpl(bookings, rides, users);

    @Test
    void approvedDriverOnlyReceivesBookingsForRidesReturnedForTheirJwtIdentity() throws Exception {
        Booking ownBooking = booking(1L, 101L, 20L);
        when(rides.getDriverRides(10L)).thenReturn(List.of(ride(101L, 10L)));
        when(bookings.findByRideIdInOrderByCreatedAtDesc(List.of(101L))).thenReturn(List.of(ownBooking));
        when(users.getDisplayName(20L, 1L)).thenReturn("Student");

        var payments = service.driverPayments(new AuthenticatedUser(10L, "approved@student.test", "DRIVER"));

        assertEquals(1, payments.size());
        assertEquals(101L, payments.get(0).rideId());
        verify(bookings).findByRideIdInOrderByCreatedAtDesc(List.of(101L));
        verify(rides, never()).getRideById(101L);
        verify(rides, never()).getRideById(202L);
    }

    @Test
    void nonDriverCannotLoadDriverPaymentHistory() {
        assertThrows(AccessDeniedException.class,
                () -> service.driverPayments(new AuthenticatedUser(10L, "student@test", "STUDENT")));
        verifyNoInteractions(bookings, rides, users);
    }

    @Test
    void studentPaymentHistoryUsesOnlyTheVerifiedStudentsBookingsAndRestrictedRideSummary() throws Exception {
        Booking ownBooking = booking(1L, 101L, 10L);
        when(bookings.findByPassengerIdOrderByCreatedAtDesc(10L)).thenReturn(List.of(ownBooking));
        when(rides.getRideSummary(101L)).thenReturn(new RideSummary(101L, 10L, "Campus", "Library", LocalDateTime.now().plusHours(1), "PENDING", BigDecimal.TEN, 1, null, null, null, null, null, null));

        var payments = service.studentPayments(new AuthenticatedUser(10L, "student@test", "STUDENT"));

        assertEquals(1, payments.size());
        assertEquals("Campus", payments.get(0).source());
        verify(rides, never()).getRideById(101L);
    }

    private RideResponse ride(Long id, Long driverId) {
        return RideResponse.builder().id(id).driverId(driverId).source("Campus")
                .destination("Library").departureTime(LocalDateTime.now().plusHours(1)).build();
    }

    private Booking booking(Long id, Long rideId, Long passengerId) throws Exception {
        Booking booking = Booking.create(rideId, passengerId, 1, BigDecimal.TEN);
        Field field = Booking.class.getDeclaredField("id");
        field.setAccessible(true);
        field.set(booking, id);
        return booking;
    }
}
