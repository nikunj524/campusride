package com.campusride.userservice.controller;

import com.campusride.userservice.dto.ProfileResponse;
import com.campusride.userservice.dto.ProfileUpdateRequest;
import com.campusride.userservice.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.AccessDeniedException;
import com.campusride.userservice.security.AuthenticatedUser;
import com.campusride.userservice.service.BookingRelationshipService;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(
        origins = "http://localhost:5173",
        methods = {RequestMethod.GET, RequestMethod.PUT, RequestMethod.OPTIONS},
        allowedHeaders = {"Authorization", "Content-Type"},
        allowCredentials = "true"
)
public class ProfileController {

    private final ProfileService profileService;
    private final BookingRelationshipService bookingRelationshipService;

    public ProfileController(ProfileService profileService, BookingRelationshipService bookingRelationshipService) {
        this.profileService = profileService;
        this.bookingRelationshipService = bookingRelationshipService;
    }

    @GetMapping
    public ResponseEntity<?> getAllUsers(Authentication authentication) {
        if (!"ADMIN".equals(currentUser(authentication).role())) {
            throw new AccessDeniedException("You do not have access to user profiles");
        }
        return ResponseEntity.ok(profileService.getAllUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProfileResponse> getProfile(@PathVariable Long id, Authentication authentication) {
        requireSelfOrAdmin(id, currentUser(authentication));
        return ResponseEntity.ok(profileService.getProfile(id));
    }

    @GetMapping("/{id}/booking/{bookingId}/contact")
    public ResponseEntity<ProfileResponse> getBookingContact(
            @PathVariable Long id, @PathVariable Long bookingId, Authentication authentication) {
        bookingRelationshipService.requirePermittedCounterparty(bookingId, id, currentUser(authentication));
        return ResponseEntity.ok(profileService.getProfile(id));
    }

    /** Minimal identity projection used by the read-only payment history flow. */
    @GetMapping("/{id}/booking/{bookingId}/display-name")
    public ResponseEntity<String> getPaymentHistoryDisplayName(
            @PathVariable Long id, @PathVariable Long bookingId, Authentication authentication) {
        AuthenticatedUser user = currentUser(authentication);
        if (!"ADMIN".equals(user.role()) && !id.equals(user.userId())) {
            bookingRelationshipService.requirePermittedPaymentHistoryCounterparty(bookingId, id, user);
        }
        ProfileResponse profile = profileService.getProfile(id);
        return ResponseEntity.ok((profile.firstName() + " " + profile.lastName()).trim());
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProfileResponse> updateProfile(
            @PathVariable Long id,
            @Valid @RequestBody ProfileUpdateRequest request, Authentication authentication
    ) {
        requireSelfOrAdmin(id, currentUser(authentication));
        return ResponseEntity.ok(profileService.updateProfile(id, request));
    }

    private AuthenticatedUser currentUser(Authentication authentication) {
        return (AuthenticatedUser) authentication.getPrincipal();
    }

    private void requireSelfOrAdmin(Long id, AuthenticatedUser currentUser) {
        if (!"ADMIN".equals(currentUser.role()) && !id.equals(currentUser.userId())) {
            throw new AccessDeniedException("You do not have access to this profile");
        }
    }
}
