package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.BookingRequest;
import com.campusride.bookingservice.dto.BookingResponse;
import com.campusride.bookingservice.dto.PaymentOrderResponse;
import com.campusride.bookingservice.dto.PaymentStatusResponse;
import com.campusride.bookingservice.dto.PaymentVerificationRequest;
import com.campusride.bookingservice.dto.RideSummary;
import com.campusride.bookingservice.entity.Booking;
import com.campusride.bookingservice.enums.BookingStatus;
import com.campusride.bookingservice.enums.PaymentStatus;
import com.campusride.bookingservice.exception.BookingNotFoundException;
import com.campusride.bookingservice.exception.InvalidBookingOperationException;
import com.campusride.bookingservice.repository.BookingRepository;
import com.campusride.bookingservice.service.BookingService;
import com.campusride.bookingservice.service.RideServiceClient;
import com.campusride.bookingservice.service.PaymentGateway;
import com.campusride.bookingservice.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final RideServiceClient rideServiceClient;
    private final PaymentGateway paymentGateway;

    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public BookingResponse createBooking(BookingRequest request, AuthenticatedUser currentUser) {
        requirePassengerRole(currentUser);
        requireMatchingUserId(request.getPassengerId(), currentUser.userId());
        log.info("Creating booking for ride {} by passenger {}", request.getRideId(), request.getPassengerId());

        // Fetch ride details from Ride Service
        var rideDetails = rideServiceClient.getRideById(request.getRideId());

        // Validate ride availability
        if (rideDetails.getDepartureTime() == null
                || !rideDetails.getDepartureTime().isAfter(java.time.LocalDateTime.now())) {
            throw new InvalidBookingOperationException("Cannot book a ride whose departure time has passed");
        }
        if (rideDetails.getAvailableSeats() < request.getSeats()) {
            throw new InvalidBookingOperationException("Not enough seats available");
        }

        // Keep historical rejected/cancelled records, but never create another active
        // request for the same passenger and ride. SERIALIZABLE plus the supporting
        // index prevents two first requests from passing this check concurrently.
        if (!bookingRepository.findActiveBookingsForUpdate(
                request.getRideId(), request.getPassengerId(),
                List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED)).isEmpty()) {
            throw new InvalidBookingOperationException("You already have an active booking for this ride");
        }

        // Calculate total price
        BigDecimal totalPrice = rideDetails.getPricePerSeat()
                .multiply(BigDecimal.valueOf(request.getSeats()));

        // Create booking
        Booking booking = Booking.create(
                request.getRideId(),
                request.getPassengerId(),
                request.getSeats(),
                totalPrice
        );

        booking = bookingRepository.save(booking);

        log.info("Booking created successfully with ID: {}", booking.getId());
        return mapToResponse(booking);
    }

    @Override
    public BookingResponse getBookingById(Long id, AuthenticatedUser currentUser) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with ID: " + id));
        requireBookingAccess(booking, currentUser);
        return mapToResponse(booking);
    }

    @Override
    public RideSummary getRideSummaryForStudent(Long id, AuthenticatedUser currentUser) {
        requireRole(currentUser, "STUDENT");
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with ID: " + id));
        requireMatchingUserId(booking.getPassengerId(), currentUser.userId());
        // The ride ID comes from the verified booking, never from the client.
        return rideServiceClient.getRideSummary(booking.getRideId());
    }

    @Override
    public List<BookingResponse> getBookingsByPassengerId(Long passengerId, AuthenticatedUser currentUser) {
        if (!isAdmin(currentUser)) {
            requirePassengerRole(currentUser);
            requireMatchingUserId(passengerId, currentUser.userId());
        }
        return bookingRepository.findByPassengerId(passengerId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<BookingResponse> getBookingsByRideId(Long rideId, AuthenticatedUser currentUser) {
        requireRideOwnerOrAdmin(rideId, currentUser);
        return bookingRepository.findByRideId(rideId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public BookingResponse updateBookingStatus(Long id, BookingStatus status, AuthenticatedUser currentUser) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with ID: " + id));
        requireDriverRideOwner(booking.getRideId(), currentUser);

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.REJECTED) {
            throw new InvalidBookingOperationException("Cannot update a cancelled or rejected booking");
        }
        if (status == BookingStatus.CONFIRMED) {
            if (booking.getStatus() == BookingStatus.PENDING) {
                rideServiceClient.confirmBookingReservation(
                        booking.getRideId(), booking.getId(), booking.getPassengerId(), booking.getSeats());
                booking.confirm();
            } else if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new InvalidBookingOperationException("Only pending bookings can be confirmed");
            }
        } else if (status == BookingStatus.REJECTED) {
            if (booking.getStatus() != BookingStatus.PENDING) {
                throw new InvalidBookingOperationException("Only pending bookings can be rejected");
            }
            booking.reject();
            booking.cancelUnpaidPayment();
        } else if (status == BookingStatus.CANCELLED) {
            if (booking.getStatus() == BookingStatus.CONFIRMED) {
                rideServiceClient.releaseBookingSeats(booking.getRideId(), booking.getId());
            }
            booking.cancel();
            booking.cancelUnpaidPayment();
        } else if (status == BookingStatus.COMPLETED && booking.getStatus() == BookingStatus.CONFIRMED) {
            booking.complete();
        } else if (status != booking.getStatus()) {
            throw new InvalidBookingOperationException("Unsupported booking status transition");
        }
        booking = bookingRepository.save(booking);

        log.info("Booking {} status updated to {}", id, status);
        return mapToResponse(booking);
    }

    @Override
    @Transactional
    public BookingResponse cancelBooking(Long id, AuthenticatedUser currentUser) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with ID: " + id));
        if (!booking.getPassengerId().equals(currentUser.userId())) {
            requireDriverRideOwner(booking.getRideId(), currentUser);
        }

        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new InvalidBookingOperationException("Cannot cancel a completed booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.REJECTED) {
            throw new InvalidBookingOperationException("Booking is already cancelled or rejected");
        }

        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            rideServiceClient.releaseBookingSeats(booking.getRideId(), booking.getId());
        }
        booking.cancel();
        booking.cancelUnpaidPayment();
        booking = bookingRepository.save(booking);

        log.info("Booking {} cancelled successfully", id);
        return mapToResponse(booking);
    }

    @Override
    @Transactional
    public PaymentOrderResponse createPaymentOrder(Long id, AuthenticatedUser currentUser) {
        Booking booking = findBookingForPaymentUpdate(id);
        requirePassengerOwner(booking, currentUser);
        requirePaymentEligible(booking);

        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            throw new InvalidBookingOperationException("Booking has already been paid");
        }
        if (booking.getPaymentStatus() == PaymentStatus.ORDER_CREATED) {
            return paymentOrderResponse(booking, amountInPaise(booking));
        }

        long amount = amountInPaise(booking);
        PaymentGateway.RazorpayOrder order = paymentGateway.createOrder(amount, "booking_" + booking.getId());
        if (order.amount() != amount || !"INR".equals(order.currency())) {
            throw new PaymentGatewayException("Payment provider returned an unexpected order amount");
        }
        booking.createPaymentOrder(order.id());
        bookingRepository.save(booking);
        return paymentOrderResponse(booking, amount);
    }

    @Override
    @Transactional
    public BookingResponse verifyPayment(Long id, PaymentVerificationRequest request, AuthenticatedUser currentUser) {
        Booking booking = findBookingForPaymentUpdate(id);
        requirePassengerOwner(booking, currentUser);

        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            if (booking.getRazorpayOrderId().equals(request.razorpayOrderId())
                    && booking.getRazorpayPaymentId().equals(request.razorpayPaymentId())) {
                return mapToResponse(booking);
            }
            throw new InvalidBookingOperationException("Payment has already been verified");
        }
        requirePaymentEligible(booking);
        if (booking.getPaymentStatus() != PaymentStatus.ORDER_CREATED
                || !request.razorpayOrderId().equals(booking.getRazorpayOrderId())) {
            throw new InvalidBookingOperationException("Payment order does not belong to this booking");
        }
        if (!paymentGateway.verifyPaymentSignature(
                request.razorpayOrderId(), request.razorpayPaymentId(), request.razorpaySignature())) {
            booking.failPayment();
            bookingRepository.save(booking);
            throw new InvalidBookingOperationException("Payment verification failed");
        }
        booking.verifyPayment(request.razorpayPaymentId());
        bookingRepository.save(booking);
        return mapToResponse(booking);
    }

    @Override
    public PaymentStatusResponse getPaymentStatus(Long id, AuthenticatedUser currentUser) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with ID: " + id));
        if (!isAdmin(currentUser)) {
            requirePassengerOwner(booking, currentUser);
        }
        return new PaymentStatusResponse(booking.getId(), paymentStatusOf(booking), booking.getPaymentVerifiedAt());
    }

    private BookingResponse mapToResponse(Booking booking) {
        return BookingResponse.builder()
                .id(booking.getId())
                .rideId(booking.getRideId())
                .passengerId(booking.getPassengerId())
                .status(booking.getStatus())
                .seats(booking.getSeats())
                .totalPrice(booking.getTotalPrice())
                .paymentStatus(paymentStatusOf(booking))
                .createdAt(booking.getCreatedAt())
                .updatedAt(booking.getUpdatedAt())
                .build();
    }

    private Booking findBookingForPaymentUpdate(Long id) {
        return bookingRepository.findByIdForPaymentUpdate(id)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with ID: " + id));
    }

    private void requirePassengerOwner(Booking booking, AuthenticatedUser currentUser) {
        requirePassengerRole(currentUser);
        requireMatchingUserId(booking.getPassengerId(), currentUser.userId());
    }

    private void requirePaymentEligible(Booking booking) {
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new InvalidBookingOperationException("Only confirmed bookings can be paid");
        }
        if (paymentStatusOf(booking) == PaymentStatus.CANCELLED) {
            throw new InvalidBookingOperationException("Payment has been cancelled");
        }
    }

    private long amountInPaise(Booking booking) {
        try {
            return booking.getTotalPrice().movePointRight(2).setScale(0, RoundingMode.UNNECESSARY).longValueExact();
        } catch (ArithmeticException exception) {
            throw new InvalidBookingOperationException("Booking total cannot be converted to paise");
        }
    }

    private PaymentOrderResponse paymentOrderResponse(Booking booking, long amount) {
        return new PaymentOrderResponse(booking.getId(), paymentGateway.publicKeyId(),
                booking.getRazorpayOrderId(), amount, "INR");
    }

    private PaymentStatus paymentStatusOf(Booking booking) {
        return booking.getPaymentStatus() == null ? PaymentStatus.NOT_STARTED : booking.getPaymentStatus();
    }

    private void requireBookingAccess(Booking booking, AuthenticatedUser currentUser) {
        if (isAdmin(currentUser) || booking.getPassengerId().equals(currentUser.userId())) {
            return;
        }
        requireDriverRideOwner(booking.getRideId(), currentUser);
    }

    private void requireRideOwnerOrAdmin(Long rideId, AuthenticatedUser currentUser) {
        if (!isAdmin(currentUser)) {
            requireDriverRideOwner(rideId, currentUser);
        }
    }

    private void requireDriverRideOwner(Long rideId, AuthenticatedUser currentUser) {
        requireRole(currentUser, "DRIVER");
        Long driverId = rideServiceClient.getRideById(rideId).getDriverId();
        requireMatchingUserId(driverId, currentUser.userId());
    }

    private void requirePassengerRole(AuthenticatedUser currentUser) {
        if (!"STUDENT".equals(currentUser.role()) && !"DRIVER".equals(currentUser.role())) {
            throw new AccessDeniedException("Only students or drivers can manage passenger bookings");
        }
    }

    private boolean isAdmin(AuthenticatedUser currentUser) {
        return "ADMIN".equals(currentUser.role());
    }

    private void requireRole(AuthenticatedUser currentUser, String role) {
        if (!role.equals(currentUser.role())) {
            throw new AccessDeniedException("Required role: " + role);
        }
    }

    private void requireMatchingUserId(Long requestedUserId, Long authenticatedUserId) {
        if (!requestedUserId.equals(authenticatedUserId)) {
            throw new AccessDeniedException("You cannot act on behalf of another user");
        }
    }
}
