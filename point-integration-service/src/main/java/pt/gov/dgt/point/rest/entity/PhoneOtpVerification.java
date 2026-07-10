package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Tracks pending and used phone number OTP verification attempts.
 * The OTP code is stored as a SHA-256 hex digest, never in plaintext.
 * Used rows are preserved for audit; only pending (used=false) rows are deleted on re-initiation.
 */
@Entity
@Table(name = "phone_otp_verifications", indexes = {
    @Index(name = "idx_otp_user_id", columnList = "user_id"),
    @Index(name = "idx_otp_expires_at", columnList = "expires_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PhoneOtpVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Keycloak internal UUID of the user (JWT sub claim).
     */
    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    /**
     * The candidate phone number being verified.
     */
    @Column(name = "phone_number", nullable = false, length = 20)
    private String phoneNumber;

    /**
     * SHA-256 hex digest of the OTP code.
     */
    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    /**
     * Expiry timestamp after which the OTP is invalid.
     */
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    /**
     * Number of failed verification attempts.
     */
    @Column(nullable = false)
    @Builder.Default
    private int attempts = 0;

    /**
     * Whether this OTP has been successfully consumed. Used rows are never deleted,
     * only pending (used=false) ones are cleaned up on re-initiation.
     */
    @Column(nullable = false)
    @Builder.Default
    private boolean used = false;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
