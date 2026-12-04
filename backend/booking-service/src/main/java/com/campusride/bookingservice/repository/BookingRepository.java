package com.campusride.bookingservice.repository;

import com.campusride.bookingservice.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Collection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.campusride.bookingservice.enums.PaymentStatus;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByPassengerId(Long passengerId);

    List<Booking> findByRideId(Long rideId);

    List<Booking> findByPassengerIdOrderByCreatedAtDesc(Long passengerId);

    List<Booking> findByRideIdInOrderByCreatedAtDesc(Collection<Long> rideIds);

    Page<Booking> findByPaymentStatus(PaymentStatus paymentStatus, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select booking from Booking booking where booking.rideId = :rideId and booking.passengerId = :passengerId and booking.status in :statuses")
    List<Booking> findActiveBookingsForUpdate(
            @org.springframework.data.repository.query.Param("rideId") Long rideId,
            @org.springframework.data.repository.query.Param("passengerId") Long passengerId,
            @org.springframework.data.repository.query.Param("statuses") Collection<com.campusride.bookingservice.enums.BookingStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select booking from Booking booking where booking.id = :id")
    java.util.Optional<Booking> findByIdForPaymentUpdate(@org.springframework.data.repository.query.Param("id") Long id);
}
