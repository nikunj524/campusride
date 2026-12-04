package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.dto.RideResponse;
import com.campusride.bookingservice.dto.RideSummary;
import jakarta.servlet.http.HttpServletRequest;
import com.campusride.bookingservice.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RideServiceClientImplTest {

    @Test
    void usesTheRestrictedSummaryPathAndBookingServiceJwt() throws Exception {
        RestTemplate restTemplate = mock(RestTemplate.class);
        HttpServletRequest request = mock(HttpServletRequest.class);
        JwtUtil jwtUtil = mock(JwtUtil.class);
        RideServiceClientImpl client = new RideServiceClientImpl(restTemplate, request, jwtUtil);
        Field url = RideServiceClientImpl.class.getDeclaredField("rideServiceUrl");
        url.setAccessible(true);
        url.set(client, "http://ride-service");
        when(jwtUtil.createBookingServiceToken()).thenReturn("service-jwt");
        RideSummary expected = new RideSummary(7L, 10L, "Campus", "Library", LocalDateTime.now().plusHours(1),
                "PENDING", BigDecimal.TEN, 3, null, "KA-01", "CAR", "Model", "Blue", 4);
        when(restTemplate.exchange(eq("http://ride-service/api/rides/internal/rides/7/summary"), eq(HttpMethod.GET),
                any(HttpEntity.class), eq(RideSummary.class))).thenReturn(ResponseEntity.ok(expected));

        RideSummary summary = client.getRideSummary(7L);

        ArgumentCaptor<HttpEntity<?>> entity = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(eq("http://ride-service/api/rides/internal/rides/7/summary"), eq(HttpMethod.GET),
                entity.capture(), eq(RideSummary.class));
        assertEquals("Bearer service-jwt", entity.getValue().getHeaders().getFirst(HttpHeaders.AUTHORIZATION));
        assertEquals("KA-01", summary.vehicleNumber());
    }

    @Test
    void forwardsTheCallerJwtWhenLoadingOnlyTheCurrentDriversRides() throws Exception {
        RestTemplate restTemplate = mock(RestTemplate.class);
        HttpServletRequest request = mock(HttpServletRequest.class);
        JwtUtil jwtUtil = mock(JwtUtil.class);
        RideServiceClientImpl client = new RideServiceClientImpl(restTemplate, request, jwtUtil);
        Field url = RideServiceClientImpl.class.getDeclaredField("rideServiceUrl");
        url.setAccessible(true);
        url.set(client, "http://ride-service");
        when(request.getHeader(HttpHeaders.AUTHORIZATION)).thenReturn("Bearer driver-jwt");
        when(restTemplate.exchange(eq("http://ride-service/api/rides/driver/10"), eq(HttpMethod.GET),
                any(HttpEntity.class), eq(RideResponse[].class)))
                .thenReturn(ResponseEntity.ok(new RideResponse[]{RideResponse.builder().id(101L).driverId(10L).build()}));

        var rides = client.getDriverRides(10L);

        ArgumentCaptor<HttpEntity<?>> entity = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(eq("http://ride-service/api/rides/driver/10"), eq(HttpMethod.GET),
                entity.capture(), eq(RideResponse[].class));
        assertEquals("Bearer driver-jwt", entity.getValue().getHeaders().getFirst(HttpHeaders.AUTHORIZATION));
        assertEquals(101L, rides.get(0).getId());
    }
}
