package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.RideResponse;
import com.campusride.bookingservice.dto.RideSummary;
import com.campusride.bookingservice.entity.Booking;
import com.campusride.bookingservice.enums.PaymentStatus;
import com.campusride.bookingservice.repository.BookingRepository;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.RideServiceClient;
import com.campusride.bookingservice.service.UserDisplayNameClient;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentHistoryServiceImplTest {
    @Test
    void studentReadsOnlyRepositoryRecordsForAuthenticatedStudentAndKeepsFullPaymentId() {
        BookingRepository bookings=mock(BookingRepository.class); RideServiceClient rides=mock(RideServiceClient.class); UserDisplayNameClient users=mock(UserDisplayNameClient.class);
        Booking booking=Booking.create(7L, 12L, 2, new BigDecimal("150.00")); booking.setPaymentStatus(PaymentStatus.PAID); booking.setRazorpayPaymentId("pay_1234ABCD");
        when(bookings.findByPassengerIdOrderByCreatedAtDesc(12L)).thenReturn(List.of(booking));
        when(rides.getRideSummary(7L)).thenReturn(new RideSummary(7L, 99L, "A", "B", LocalDateTime.now().plusDays(1), "PENDING", BigDecimal.TEN, 1, null, null, null, null, null, null));
        var result=new PaymentHistoryServiceImpl(bookings,rides,users).studentPayments(new AuthenticatedUser(12L,"s@test","STUDENT"));
        assertEquals(1,result.size()); assertEquals("pay_1234ABCD",result.get(0).paymentId()); assertNull(result.get(0).driverName());
        verify(bookings).findByPassengerIdOrderByCreatedAtDesc(12L); verify(bookings,never()).findAll(any(org.springframework.data.domain.Sort.class));
    }
    @Test
    void driverPaymentIdIsMaskedAndWrongRoleIsRejected() {
        BookingRepository bookings=mock(BookingRepository.class); RideServiceClient rides=mock(RideServiceClient.class); UserDisplayNameClient users=mock(UserDisplayNameClient.class);
        Booking booking=Booking.create(7L, 12L, 1, BigDecimal.TEN); booking.setRazorpayPaymentId("pay_1234ABCD");
        when(rides.getDriverRides(99L)).thenReturn(List.of(RideResponse.builder().id(7L).driverId(99L).build()));
        when(bookings.findByRideIdInOrderByCreatedAtDesc(List.of(7L))).thenReturn(List.of(booking));
        when(users.getDisplayName(12L,null)).thenReturn("Student Name");
        var service=new PaymentHistoryServiceImpl(bookings,rides,users);
        assertEquals("pay_****ABCD",service.driverPayments(new AuthenticatedUser(99L,"d@test","DRIVER")).get(0).paymentId());
        assertThrows(AccessDeniedException.class,()->service.adminPayments(new AuthenticatedUser(12L,"s@test","STUDENT"),null,0,20));
    }
}
