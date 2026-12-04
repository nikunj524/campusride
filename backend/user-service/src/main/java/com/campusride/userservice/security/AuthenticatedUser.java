package com.campusride.userservice.security;

import java.security.Principal;

public record AuthenticatedUser(Long userId, String email, String role) implements Principal {
    @Override
    public String getName() {
        return email;
    }
}
