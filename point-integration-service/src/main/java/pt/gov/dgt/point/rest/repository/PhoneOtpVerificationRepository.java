package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.PhoneOtpVerification;

import java.util.Optional;

/**
 * Repository for {@link PhoneOtpVerification} entity operations.
 * One active (used=false) OTP per user is enforced by delete-before-insert in the service.
 */
@Repository
public interface PhoneOtpVerificationRepository extends JpaRepository<PhoneOtpVerification, Long> {

    /**
     * Find the active (not yet consumed) OTP for a user, if any.
     * There is at most one active OTP per user due to the delete-before-insert invariant.
     */
    Optional<PhoneOtpVerification> findByUserIdAndUsedFalse(String userId);

    /**
     * Delete only pending (unused) OTPs for a user.
     * Used rows are preserved to maintain an audit trail of past verifications.
     */
    void deleteByUserIdAndUsedFalse(String userId);
}
