package com.campusride.bookingservice.service.impl;

import com.campusride.bookingservice.service.UserDisplayNameClient;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

@Service @RequiredArgsConstructor
public class UserDisplayNameClientImpl implements UserDisplayNameClient {
    private final RestTemplate restTemplate;
    private final HttpServletRequest request;
    @Value("${user.service.url}") private String userServiceUrl;
    @Override public String getDisplayName(Long userId, Long bookingId) {
        HttpHeaders headers = new HttpHeaders();
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization != null) headers.set(HttpHeaders.AUTHORIZATION, authorization);
        ResponseEntity<String> response = restTemplate.exchange(userServiceUrl + "/api/users/" + userId
                + "/booking/" + bookingId + "/display-name", HttpMethod.GET, new HttpEntity<>(headers), String.class);
        return response.getBody();
    }
}
