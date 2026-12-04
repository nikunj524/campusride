package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.*;
import com.campusride.bookingservice.entity.Booking;
import com.campusride.bookingservice.enums.PaymentStatus;
import com.campusride.bookingservice.repository.BookingRepository;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.*;

@Service @RequiredArgsConstructor
public class PaymentHistoryServiceImpl implements PaymentHistoryService {
    private final BookingRepository bookings; private final RideServiceClient rides; private final UserDisplayNameClient users;
    public List<PaymentHistoryItem> studentPayments(AuthenticatedUser user) {
        require(user, "STUDENT");
        return bookings.findByPassengerIdOrderByCreatedAtDesc(user.userId()).stream()
                .map(b -> item(b, rides.getRideSummary(b.getRideId()), true, false)).toList();
    }
    public List<PaymentHistoryItem> driverPayments(AuthenticatedUser user) {
        require(user, "DRIVER");
        Map<Long, RideResponse> driverRides = new HashMap<>();
        for (RideResponse ride : rides.getDriverRides(user.userId())) {
            driverRides.put(ride.getId(), ride);
        }
        if (driverRides.isEmpty()) {
            return List.of();
        }
        return bookings.findByRideIdInOrderByCreatedAtDesc(new ArrayList<>(driverRides.keySet())).stream()
                .filter(b -> driverRides.containsKey(b.getRideId()))
                .map(b -> item(b, driverRides.get(b.getRideId()), false, true)).toList();
    }
    public AdminPaymentHistoryResponse adminPayments(AuthenticatedUser user, PaymentStatus status, int page, int size) {
        require(user, "ADMIN"); int safePage=Math.max(0,page), safeSize=Math.min(100,Math.max(1,size));
        Pageable pageable=PageRequest.of(safePage,safeSize,Sort.by(Sort.Direction.DESC,"createdAt"));
        Page<Booking> result=status == null ? bookings.findAll(pageable) : bookings.findByPaymentStatus(status,pageable);
        List<Booking> all=bookings.findAll();
        PaymentHistorySummary summary=new PaymentHistorySummary(all.size(), all.stream().filter(b->status(b)==PaymentStatus.PAID).count(),
                all.stream().filter(b->status(b)==PaymentStatus.PAID).map(Booking::getTotalPrice).reduce(BigDecimal.ZERO,BigDecimal::add),
                all.stream().filter(b->status(b)==PaymentStatus.ORDER_CREATED).count(), all.stream().filter(b->status(b)==PaymentStatus.FAILED).count(), all.stream().filter(b->status(b)==PaymentStatus.CANCELLED).count());
        return new AdminPaymentHistoryResponse(result.getContent().stream().map(b->item(b,false,false)).toList(),result.getNumber(),result.getSize(),result.getTotalElements(),result.getTotalPages(),summary);
    }
    private PaymentHistoryItem item(Booking b, boolean studentView, boolean driverView) {
        return item(b, rides.getRideById(b.getRideId()), studentView, driverView);
    }
    private PaymentHistoryItem item(Booking b, RideResponse r, boolean studentView, boolean driverView) {
        String student=studentView?null:users.getDisplayName(b.getPassengerId(),b.getId());
        String driver=driverView?null:users.getDisplayName(r.getDriverId(),b.getId());
        String id=b.getRazorpayPaymentId(); if(driverView && id!=null) id=mask(id);
        return new PaymentHistoryItem(b.getId(),b.getRideId(),r.getSource(),r.getDestination(),r.getDepartureTime(),b.getSeats(),b.getTotalPrice(),b.getStatus(),status(b),b.getPaymentVerifiedAt(),b.getCreatedAt(),student,driver,id);
    }
    private PaymentHistoryItem item(Booking b, RideSummary r, boolean studentView, boolean driverView) {
        String id = b.getRazorpayPaymentId();
        if (driverView && id != null) id = mask(id);
        return new PaymentHistoryItem(b.getId(), b.getRideId(), r.source(), r.destination(), r.departureTime(),
                b.getSeats(), b.getTotalPrice(), b.getStatus(), status(b), b.getPaymentVerifiedAt(), b.getCreatedAt(),
                studentView ? null : users.getDisplayName(b.getPassengerId(), b.getId()), null, id);
    }
    private PaymentStatus status(Booking b){return b.getPaymentStatus()==null?PaymentStatus.NOT_STARTED:b.getPaymentStatus();}
    private String mask(String id){ return id.length()<=4?"****":"pay_****"+id.substring(id.length()-4); }
    private void require(AuthenticatedUser u,String role){if(!role.equals(u.role())) throw new AccessDeniedException("Required role: "+role);}
}
