package com.agrobodega.infrastructure.security;

import org.springframework.security.core.Authentication;

public final class Roles {

    private Roles() {
    }

    /** true solo si la persona autenticada tiene el rol de propietario. */
    public static boolean isOwner(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_OWNER".equals(a.getAuthority()));
    }
}
