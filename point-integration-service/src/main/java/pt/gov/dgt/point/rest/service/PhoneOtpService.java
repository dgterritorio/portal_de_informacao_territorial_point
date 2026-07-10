package pt.gov.dgt.point.rest.service;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.entity.PhoneOtpVerification;
import pt.gov.dgt.point.rest.repository.PhoneOtpVerificationRepository;
import pt.gov.dgt.point.rest.service.notification.NotificationProvider;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;

/**
 * Manages OTP-based verification of candidate phone numbers.
 *
 * <p>Flow:
 * <ol>
 *   <li>{@link #initiateVerification} generates a code, stores its SHA-256 hash,
 *       sends an SMS (or skips in dummy mode), and returns the expiry window.</li>
 *   <li>{@link #verifyCode} validates the submitted code and returns a typed result
 *       the controller maps to HTTP responses.</li>
 * </ol>
 *
 * <p>Dummy mode ({@code OTP_DUMMY_MODE=true}): no SMS is sent; only {@value #DUMMY_CODE}
 * is accepted as a valid code. A WARN is logged on startup so this mode cannot
 * silently reach production.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PhoneOtpService {

    private static final String DUMMY_CODE = "000000";
    private static final String TEMPLATE_NAME = "phone_otp";

    private final PhoneOtpVerificationRepository otpRepository;

    @Qualifier("smsNotificationProvider")
    private final NotificationProvider smsNotificationProvider;

    private final RndgTemplateService rndgTemplateService;

    @Value("${otp.dummy-mode:false}")
    private boolean dummyMode;

    @Value("${otp.expiry-minutes:10}")
    private int expiryMinutes;

    @Value("${otp.max-attempts:5}")
    private int maxAttempts;

    @PostConstruct
    void warnIfDummyMode() {
        if (dummyMode) {
            log.warn("OTP dummy mode is ACTIVE — SMS will not be sent and code {} will be accepted", DUMMY_CODE);
        }
    }

    /**
     * Initiates phone verification for {@code userId} with the candidate {@code phoneNumber}.
     * Any previous pending OTP for this user is invalidated. The new OTP is sent via SMS
     * (unless dummy mode is active).
     *
     * @param userId      Keycloak UUID of the requesting user
     * @param phoneNumber candidate phone number to verify
     * @param locale      user's preferred locale ({@code "pt"} or {@code "en"})
     * @return expiry window in minutes (for inclusion in the API response)
     */
    @Transactional
    public int initiateVerification(String userId, String phoneNumber, String locale) {
        otpRepository.deleteByUserIdAndUsedFalse(userId);

        String code = dummyMode ? DUMMY_CODE : generateCode();
        String codeHash = hash(code);

        PhoneOtpVerification otp = PhoneOtpVerification.builder()
                .userId(userId)
                .phoneNumber(phoneNumber)
                .codeHash(codeHash)
                .expiresAt(LocalDateTime.now().plusMinutes(expiryMinutes))
                .build();
        otpRepository.save(otp);

        if (dummyMode) {
            log.warn("OTP dummy mode active — SMS not sent for user {}", userId);
        } else {
            sendOtpSms(phoneNumber, code, locale);
        }

        return expiryMinutes;
    }

    /**
     * Verifies the code submitted by {@code userId}.
     *
     * @param userId    Keycloak UUID of the requesting user
     * @param inputCode the code entered by the user
     * @return a {@link VerifyResult} describing the outcome
     */
    @Transactional
    public VerifyResult verifyCode(String userId, String inputCode) {
        Optional<PhoneOtpVerification> otpOpt = otpRepository.findByUserIdAndUsedFalse(userId);

        if (otpOpt.isEmpty()) {
            return VerifyResult.expired();
        }

        PhoneOtpVerification otp = otpOpt.get();

        if (otp.getExpiresAt().isBefore(LocalDateTime.now())) {
            return VerifyResult.expired();
        }

        if (otp.getAttempts() >= maxAttempts) {
            return VerifyResult.maxAttempts();
        }

        if (!MessageDigest.isEqual(
                hash(inputCode).getBytes(StandardCharsets.UTF_8),
                otp.getCodeHash().getBytes(StandardCharsets.UTF_8))) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            return VerifyResult.invalidCode(maxAttempts - otp.getAttempts());
        }

        otp.setUsed(true);
        otpRepository.save(otp);
        return VerifyResult.success(otp.getPhoneNumber());
    }

    // --- private helpers ---

    private String generateCode() {
        return String.format("%06d", new SecureRandom().nextInt(1_000_000));
    }

    private String hash(String code) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(code.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private void sendOtpSms(String phoneNumber, String code, String locale) {
        Map<String, Object> model = Map.of(
                "code", code,
                "expiryMinutes", expiryMinutes,
                "locale", locale != null ? locale : "pt"
        );

        // Render the message body. SmsNotificationProvider.buildSmsMessage() produces
        // subject + ": " + content, so "PoInT" is set as subject to get "PoInT: <body>".
        String body = rndgTemplateService
                .render(AlertNotification.NotificationChannel.SMS, TEMPLATE_NAME, model)
                .trim();

        AlertNotification notification = AlertNotification.builder()
                .recipientAddress(phoneNumber)
                .subject("PoInT")
                .content(body)
                .channel(AlertNotification.NotificationChannel.SMS)
                .alertId(0L)   // sentinel — this notification is not persisted
                .userId("")
                .build();

        NotificationProvider.NotificationResult result = smsNotificationProvider.send(notification);
        if (!result.success()) {
            log.warn("OTP SMS delivery failed for number ending in …{}: {}",
                    phoneNumber.substring(Math.max(0, phoneNumber.length() - 3)),
                    result.errorMessage());
        }
    }

    // --- result types ---

    public enum Outcome {
        SUCCESS, INVALID_CODE, EXPIRED, MAX_ATTEMPTS
    }

    /**
     * Typed result of a {@link #verifyCode} call.
     *
     * @param outcome           the verification outcome
     * @param phoneNumber       the verified phone number (non-null only on {@link Outcome#SUCCESS})
     * @param attemptsRemaining remaining attempts before lockout (meaningful for {@link Outcome#INVALID_CODE})
     */
    public record VerifyResult(Outcome outcome, String phoneNumber, int attemptsRemaining) {

        static VerifyResult success(String phoneNumber) {
            return new VerifyResult(Outcome.SUCCESS, phoneNumber, 0);
        }

        static VerifyResult invalidCode(int attemptsRemaining) {
            return new VerifyResult(Outcome.INVALID_CODE, null, attemptsRemaining);
        }

        static VerifyResult expired() {
            return new VerifyResult(Outcome.EXPIRED, null, 0);
        }

        static VerifyResult maxAttempts() {
            return new VerifyResult(Outcome.MAX_ATTEMPTS, null, 0);
        }
    }
}
