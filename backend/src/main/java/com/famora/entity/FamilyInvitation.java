package com.famora.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "family_invitations", indexes = {
    @Index(name = "idx_fi_family", columnList = "family_id"),
    @Index(name = "idx_fi_email", columnList = "email"),
    @Index(name = "idx_fi_token", columnList = "token")
})
public class FamilyInvitation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "invited_by_user_id", nullable = false)
    private User invitedByUser;

    @Column(nullable = false, length = 160)
    private String email;

    @Column(name = "invited_name", length = 120)
    private String invitedName;

    @Column(name = "relation_label", length = 50)
    private String relationLabel = "Member";

    @Column(nullable = false, length = 20)
    private String role = "MEMBER";

    @Column(nullable = false, unique = true, length = 128)
    private String token;

    @Column(nullable = false, length = 20)
    private String status = "PENDING"; // PENDING, ACCEPTED, DECLINED, EXPIRED

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Family getFamily() { return family; }
    public void setFamily(Family family) { this.family = family; }
    public User getInvitedByUser() { return invitedByUser; }
    public void setInvitedByUser(User invitedByUser) { this.invitedByUser = invitedByUser; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getInvitedName() { return invitedName; }
    public void setInvitedName(String invitedName) { this.invitedName = invitedName; }
    public String getRelationLabel() { return relationLabel; }
    public void setRelationLabel(String relationLabel) { this.relationLabel = relationLabel; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public LocalDateTime getRespondedAt() { return respondedAt; }
    public void setRespondedAt(LocalDateTime respondedAt) { this.respondedAt = respondedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
