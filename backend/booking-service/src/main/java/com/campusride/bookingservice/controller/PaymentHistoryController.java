package com.campusride.bookingservice.controller;

import com.campusride.bookingservice.dto.*;
import com.campusride.bookingservice.enums.PaymentStatus;
import com.campusride.bookingservice.security.AuthenticatedUser;
import com.campusride.bookingservice.service.PaymentHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequiredArgsConstructor
public class PaymentHistoryController {
 private final PaymentHistoryService service;
 @GetMapping("/api/payments/student/me") public List<PaymentHistoryItem> student(Authentication a){return service.studentPayments((AuthenticatedUser)a.getPrincipal());}
 @GetMapping("/api/payments/driver/me") public List<PaymentHistoryItem> driver(Authentication a){return service.driverPayments((AuthenticatedUser)a.getPrincipal());}
 @GetMapping("/api/admin/payments") public AdminPaymentHistoryResponse admin(Authentication a,@RequestParam(required=false) PaymentStatus status,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return service.adminPayments((AuthenticatedUser)a.getPrincipal(),status,page,size);}
}
