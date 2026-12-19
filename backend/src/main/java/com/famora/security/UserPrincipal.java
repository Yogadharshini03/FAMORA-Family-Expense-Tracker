package com.famora.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class UserPrincipal implements UserDetails {
    private final Long id;
    private final String email;
    private final String fullName;
    private final String password;
    private final String role;
    private final Long familyId;
    private final Long familyMemberId;
    private final boolean active;

    public UserPrincipal(Long id, String email, String fullName, String password,
                         String role, Long familyId, Long familyMemberId, boolean active) {
        this.id = id;
        this.email = email;
        this.fullName = fullName;
        this.password = password;
        this.role = role != null ? role : "MEMBER";
        this.familyId = familyId;
        this.familyMemberId = familyMemberId;
        this.active = active;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getRole() { return role; }
    public Long getFamilyId() { return familyId; }
    public Long getFamilyMemberId() { return familyMemberId; }
    public boolean isAdmin() { return "ADMIN".equalsIgnoreCase(role); }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()));
    }

    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return email; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return active; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return active; }
}
