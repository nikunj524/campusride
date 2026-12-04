package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.BookingRequest;
import com.campusride.bookingservice.dto.RideResponse;
import com.campusride.bookingservice.dto.RideSummary;
import com.campusride.bookingservice.entity.Booking;
import com.campusride.bookingservice.enums.BookingStatus;
import com.campusride.bookingservice.repository.BookingRepository;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.RideServiceClient;
import com.campusride.bookingservice.service.PaymentGateway;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.anyList;

class BookingServiceImplSecurityTest {

    private final BookingRepository bookingRepository = mock(BookingRepository.class);
    private final RideServiceClient rideServiceClient = mock(RideServiceClient.class);
    private final PaymentGateway paymentGateway = mock(PaymentGateway.class);
    private final BookingServiceImpl bookingService = new BookingServiceImpl(bookingRepository, rideServiceClient, paymentGateway);

    @Test
    void rejectsBookingForAnotherPassengerId() {
        BookingRequest request = new BookingRequest();
        request.setRideId(7L);
        request.setPassengerId(99L);
        request.setSeats(1);

        assertThrows(AccessDeniedException.class,
                () -> bookingService.createBooking(request, new AuthenticatedUser(42L, "student@test", "STUDENT")));
        verifyNoInteractions(bookingRepository, rideServiceClient);
    }

    @Test
    void rejectsBookingDetailsForAnotherPassenger() throws Exception {
        Booking booking = booking(7L, 20L);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));

        assertThrows(AccessDeniedException.class,
                () -> bookingService.getBookingById(1L, new AuthenticatedUser(30L, "other@test", "STUDENT")));
        verifyNoInteractions(rideServiceClient);
    }

    @Test
    void returnsRejectedStudentsRideSummaryUsingTheVerifiedBookingRideId() throws Exception {
        Booking booking = booking(7L, 20L);
        booking.reject();
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(rideServiceClient.getRideSummary(7L)).thenReturn(
                summary(7L));

        RideSummary summary = bookingService.getRideSummaryForStudent(1L,
                new AuthenticatedUser(20L, "student@test", "STUDENT"));

        org.junit.jupiter.api.Assertions.assertEquals(7L, summary.rideId());
        org.junit.jupiter.api.Assertions.assertEquals("Campus", summary.source());
        verify(rideServiceClient).getRideSummary(7L);
        verify(rideServiceClient, never()).getRideById(7L);
    }

    @Test
    void returnsRideSummaryForPendingConfirmedAndCancelledOwnerBookings() throws Exception {
        for (BookingStatus status : List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.CANCELLED)) {
            Booking booking = booking(7L, 20L);
            if (status == BookingStatus.CONFIRMED) booking.confirm();
            if (status == BookingStatus.CANCELLED) booking.cancel();
            when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
            when(rideServiceClient.getRideSummary(7L)).thenReturn(summary(7L));

            RideSummary summary = bookingService.getRideSummaryForStudent(1L,
                    new AuthenticatedUser(20L, "student@test", "STUDENT"));

            org.junit.jupiter.api.Assertions.assertEquals(7L, summary.rideId(), status.name());
        }
    }

    @Test
    void rejectsRideSummaryForAnotherStudentsBooking() throws Exception {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking(7L, 20L)));

        assertThrows(AccessDeniedException.class, () -> bookingService.getRideSummaryForStudent(1L,
                new AuthenticatedUser(30L, "other@test", "STUDENT")));
        verifyNoInteractions(rideServiceClient);
    }

    @Test
    void rejectsDriverStatusUpdateForRideOwnedByAnotherDriver() throws Exception {
        Booking booking = booking(7L, 20L);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        RideResponse ride = RideResponse.builder().id(7L).driverId(10L).build();
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);

        assertThrows(AccessDeniedException.class,
                () -> bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED,
                        new AuthenticatedUser(30L, "driver@test", "DRIVER")));
    }

    @Test
    void createsPendingBookingWithoutReservingSeats() {
        BookingRequest request = new BookingRequest();
        request.setRideId(7L);
        request.setPassengerId(20L);
        request.setSeats(2);
        RideResponse ride = RideResponse.builder().id(7L).availableSeats(4).pricePerSeat(BigDecimal.TEN)
                .departureTime(LocalDateTime.now().plusHours(1)).build();
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);
        when(bookingRepository.save(org.mockito.ArgumentMatchers.any(Booking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = bookingService.createBooking(request, new AuthenticatedUser(20L, "student@test", "STUDENT"));

        org.junit.jupiter.api.Assertions.assertEquals(BookingStatus.PENDING, response.getStatus());
        verify(bookingRepository).save(org.mockito.ArgumentMatchers.any(Booking.class));
        verify(rideServiceClient).getRideById(7L);
    }

    @Test
    void preventsSecondPendingBookingForSamePassengerAndRide() throws Exception {
        BookingRequest request = new BookingRequest();
        request.setRideId(7L);
        request.setPassengerId(20L);
        request.setSeats(1);
        RideResponse ride = RideResponse.builder().id(7L).availableSeats(4).pricePerSeat(BigDecimal.TEN)
                .departureTime(LocalDateTime.now().plusHours(1)).build();
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);
        when(bookingRepository.findActiveBookingsForUpdate(org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq(20L), anyList())).thenReturn(List.of(booking(7L, 20L)));

        assertThrows(com.campusride.bookingservice.exception.InvalidBookingOperationException.class,
                () -> bookingService.createBooking(request, new AuthenticatedUser(20L, "student@test", "STUDENT")));
        verify(bookingRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void rejectedBookingDoesNotBlockRebooking() throws Exception {
        BookingRequest request = new BookingRequest();
        request.setRideId(7L);
        request.setPassengerId(20L);
        request.setSeats(1);
        RideResponse ride = RideResponse.builder().id(7L).availableSeats(4).pricePerSeat(BigDecimal.TEN)
                .departureTime(LocalDateTime.now().plusHours(1)).build();
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);
        when(bookingRepository.findActiveBookingsForUpdate(org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq(20L), anyList())).thenReturn(List.of());
        when(bookingRepository.save(org.mockito.ArgumentMatchers.any(Booking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = bookingService.createBooking(request, new AuthenticatedUser(20L, "student@test", "STUDENT"));
        org.junit.jupiter.api.Assertions.assertEquals(BookingStatus.PENDING, response.getStatus());
    }

    @Test
    void rejectsBookingForPastDepartureTime() {
        BookingRequest request = new BookingRequest();
        request.setRideId(7L);
        request.setPassengerId(20L);
        request.setSeats(1);
        RideResponse ride = RideResponse.builder().id(7L).availableSeats(4).pricePerSeat(BigDecimal.TEN)
                .departureTime(LocalDateTime.now().minusMinutes(1)).build();
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);

        assertThrows(com.campusride.bookingservice.exception.InvalidBookingOperationException.class,
                () -> bookingService.createBooking(request, new AuthenticatedUser(20L, "student@test", "STUDENT")));
        verifyNoInteractions(bookingRepository);
    }

    @Test
    void confirmsOnceAndReleasesOnlyConfirmedReservationOnCancellation() throws Exception {
        Booking booking = booking(7L, 20L);
        RideResponse ride = RideResponse.builder().id(7L).driverId(10L).build();
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);
        when(bookingRepository.save(booking)).thenReturn(booking);
        AuthenticatedUser driver = new AuthenticatedUser(10L, "driver@test", "DRIVER");

        bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED, driver);
        bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED, driver);
        bookingService.cancelBooking(1L, new AuthenticatedUser(20L, "student@test", "STUDENT"));

        verify(rideServiceClient).confirmBookingReservation(7L, 1L, 20L, 1);
        verify(rideServiceClient).releaseBookingSeats(7L, 1L);
        org.junit.jupiter.api.Assertions.assertEquals(BookingStatus.CANCELLED, booking.getStatus());
    }

    @Test
    void driverCanRejectOwnPendingBookingWithoutChangingCapacity() throws Exception {
        Booking booking = booking(7L, 20L);
        RideResponse ride = RideResponse.builder().id(7L).driverId(10L).build();
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);
        when(bookingRepository.save(booking)).thenReturn(booking);

        bookingService.updateBookingStatus(1L, BookingStatus.REJECTED,
                new AuthenticatedUser(10L, "driver@test", "DRIVER"));

        org.junit.jupiter.api.Assertions.assertEquals(BookingStatus.REJECTED, booking.getStatus());
        verify(rideServiceClient, never()).confirmBookingReservation(7L, 1L, 20L, 1);
        verify(rideServiceClient, never()).releaseBookingSeats(7L, 1L);
    }

    @Test
    void passengerCannotAcceptOrRejectBooking() throws Exception {
        Booking booking = booking(7L, 20L);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));

        assertThrows(AccessDeniedException.class,
                () -> bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED,
                        new AuthenticatedUser(20L, "student@test", "STUDENT")));
        assertThrows(AccessDeniedException.class,
                () -> bookingService.updateBookingStatus(1L, BookingStatus.REJECTED,
                        new AuthenticatedUser(20L, "student@test", "STUDENT")));
        verifyNoInteractions(rideServiceClient);
    }

    @Test
    void insufficientSeatsPreventConfirmationBeforeBookingIsUpdated() throws Exception {
        Booking booking = booking(7L, 20L);
        RideResponse ride = RideResponse.builder().id(7L).driverId(10L).build();
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(rideServiceClient.getRideById(7L)).thenReturn(ride);
        doThrow(new IllegalArgumentException("Not enough seats available"))
                .when(rideServiceClient).confirmBookingReservation(7L, 1L, 20L, 1);

        assertThrows(IllegalArgumentException.class,
                () -> bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED,
                        new AuthenticatedUser(10L, "driver@test", "DRIVER")));

        org.junit.jupiter.api.Assertions.assertEquals(BookingStatus.PENDING, booking.getStatus());
        verify(bookingRepository, never()).save(booking);
    }

    private Booking booking(Long rideId, Long passengerId) throws Exception {
        Booking booking = Booking.create(rideId, passengerId, 1, BigDecimal.TEN);
        Field id = Booking.class.getDeclaredField("id");
        id.setAccessible(true);
        id.set(booking, 1L);
        return booking;
    }

    private RideSummary summary(Long rideId) {
        return new RideSummary(rideId, 10L, "Campus", "Library", LocalDateTime.now().plusHours(1),
                "PENDING", BigDecimal.TEN, 4, null, "KA-01-AB-1234", "CAR", "Model", "Blue", 4);
    }
}
