package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.entity.PhoneOtpVerification;
import pt.gov.dgt.point.rest.repository.PhoneOtpVerificationRepository;
import pt.gov.dgt.point.rest.service.notification.NotificationProvider;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PhoneOtpService Tests")
class PhoneOtpServiceTest {

    // SHA-256 of "123456" — used to pre-populate codeHash in test entities
    private static final String CODE_123456 = "123456";
    private static final String HASH_123456 =
            "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92";

    private static final String DUMMY_CODE       = "000000";
    private static final String TEST_USER_ID     = "user-uuid-1234";
    private static final String TEST_PHONE       = "912345678";
    private static final int    EXPIRY_MINUTES   = 10;
    private static final int    MAX_ATTEMPTS     = 5;

    @Mock
    private PhoneOtpVerificationRepository otpRepository;

    @Mock
    private NotificationProvider smsNotificationProvider;

    @Mock
    private RndgTemplateService rndgTemplateService;

    private PhoneOtpService service;

    @BeforeEach
    void setUp() {
        // Construct manually to avoid issues with @Qualifier on the injected field
        service = new PhoneOtpService(otpRepository, smsNotificationProvider, rndgTemplateService);
        ReflectionTestUtils.setField(service, "dummyMode", false);
        ReflectionTestUtils.setField(service, "expiryMinutes", EXPIRY_MINUTES);
        ReflectionTestUtils.setField(service, "maxAttempts", MAX_ATTEMPTS);
    }

    // -----------------------------------------------------------------------
    // initiateVerification
    // -----------------------------------------------------------------------

    @Test
    @DisplayName("initiateVerification should delete pending OTPs, save new OTP, send SMS, and return expiry")
    void initiateVerification_happyPath() {
        when(rndgTemplateService.render(any(), anyString(), any()))
                .thenReturn("Your verification code is 000000.");
        when(smsNotificationProvider.send(any()))
                .thenReturn(NotificationProvider.NotificationResult.success("msg-id"));

        int result = service.initiateVerification(TEST_USER_ID, TEST_PHONE, "pt");

        assertThat(result).isEqualTo(EXPIRY_MINUTES);
        verify(otpRepository).deleteByUserIdAndUsedFalse(TEST_USER_ID);
        ArgumentCaptor<PhoneOtpVerification> saved = ArgumentCaptor.forClass(PhoneOtpVerification.class);
        verify(otpRepository).save(saved.capture());
        assertThat(saved.getValue().getUserId()).isEqualTo(TEST_USER_ID);
        assertThat(saved.getValue().getPhoneNumber()).isEqualTo(TEST_PHONE);
        assertThat(saved.getValue().getCodeHash()).isNotBlank().hasSize(64);
        assertThat(saved.getValue().isUsed()).isFalse();
        verify(smsNotificationProvider).send(any(AlertNotification.class));
    }

    @Test
    @DisplayName("initiateVerification in dummy mode should not send SMS and accept DUMMY_CODE")
    void initiateVerification_dummyMode_doesNotSendSms() {
        ReflectionTestUtils.setField(service, "dummyMode", true);

        int result = service.initiateVerification(TEST_USER_ID, TEST_PHONE, "pt");

        assertThat(result).isEqualTo(EXPIRY_MINUTES);
        verify(smsNotificationProvider, never()).send(any());
        ArgumentCaptor<PhoneOtpVerification> saved = ArgumentCaptor.forClass(PhoneOtpVerification.class);
        verify(otpRepository).save(saved.capture());
        // Dummy code must produce a hash that the service will accept for "000000"
        assertThat(saved.getValue().getCodeHash()).isEqualTo(sha256(DUMMY_CODE));
    }

    @Test
    @DisplayName("initiateVerification should continue gracefully when SMS delivery fails")
    void initiateVerification_smsFailure_doesNotThrow() {
        when(rndgTemplateService.render(any(), anyString(), any()))
                .thenReturn("code text");
        when(smsNotificationProvider.send(any()))
                .thenReturn(NotificationProvider.NotificationResult.failure("gateway down"));

        // Must not throw; returns expiry regardless
        int result = service.initiateVerification(TEST_USER_ID, TEST_PHONE, "en");

        assertThat(result).isEqualTo(EXPIRY_MINUTES);
    }

    // -----------------------------------------------------------------------
    // verifyCode
    // -----------------------------------------------------------------------

    @Test
    @DisplayName("verifyCode should return SUCCESS and mark OTP used when code matches")
    void verifyCode_correctCode_returnsSuccess() {
        PhoneOtpVerification otp = pendingOtp(HASH_123456, 0, LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findByUserIdAndUsedFalse(TEST_USER_ID)).thenReturn(Optional.of(otp));

        PhoneOtpService.VerifyResult result = service.verifyCode(TEST_USER_ID, CODE_123456);

        assertThat(result.outcome()).isEqualTo(PhoneOtpService.Outcome.SUCCESS);
        assertThat(result.phoneNumber()).isEqualTo(TEST_PHONE);
        assertThat(otp.isUsed()).isTrue();
        verify(otpRepository).save(otp);
    }

    @Test
    @DisplayName("verifyCode should return EXPIRED when no active OTP exists")
    void verifyCode_noActivoOtp_returnsExpired() {
        when(otpRepository.findByUserIdAndUsedFalse(TEST_USER_ID)).thenReturn(Optional.empty());

        PhoneOtpService.VerifyResult result = service.verifyCode(TEST_USER_ID, CODE_123456);

        assertThat(result.outcome()).isEqualTo(PhoneOtpService.Outcome.EXPIRED);
        verify(otpRepository, never()).save(any());
    }

    @Test
    @DisplayName("verifyCode should return EXPIRED when OTP has passed its expiry timestamp")
    void verifyCode_expiredOtp_returnsExpired() {
        PhoneOtpVerification otp = pendingOtp(HASH_123456, 0, LocalDateTime.now().minusMinutes(1));
        when(otpRepository.findByUserIdAndUsedFalse(TEST_USER_ID)).thenReturn(Optional.of(otp));

        PhoneOtpService.VerifyResult result = service.verifyCode(TEST_USER_ID, CODE_123456);

        assertThat(result.outcome()).isEqualTo(PhoneOtpService.Outcome.EXPIRED);
    }

    @Test
    @DisplayName("verifyCode should return INVALID_CODE and increment attempts on wrong code")
    void verifyCode_wrongCode_incrementsAttemptsAndReturnsInvalidCode() {
        PhoneOtpVerification otp = pendingOtp(HASH_123456, 2, LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findByUserIdAndUsedFalse(TEST_USER_ID)).thenReturn(Optional.of(otp));

        PhoneOtpService.VerifyResult result = service.verifyCode(TEST_USER_ID, "999999");

        assertThat(result.outcome()).isEqualTo(PhoneOtpService.Outcome.INVALID_CODE);
        assertThat(result.attemptsRemaining()).isEqualTo(MAX_ATTEMPTS - 3);   // 3 after increment
        assertThat(otp.getAttempts()).isEqualTo(3);
        verify(otpRepository).save(otp);
    }

    @Test
    @DisplayName("verifyCode should return MAX_ATTEMPTS when attempt limit already reached")
    void verifyCode_maxAttemptsReached_returnsMaxAttempts() {
        PhoneOtpVerification otp = pendingOtp(HASH_123456, MAX_ATTEMPTS, LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findByUserIdAndUsedFalse(TEST_USER_ID)).thenReturn(Optional.of(otp));

        PhoneOtpService.VerifyResult result = service.verifyCode(TEST_USER_ID, CODE_123456);

        assertThat(result.outcome()).isEqualTo(PhoneOtpService.Outcome.MAX_ATTEMPTS);
        verify(otpRepository, never()).save(any());
    }

    @Test
    @DisplayName("verifyCode in dummy mode should accept '000000' as valid code")
    void verifyCode_dummyMode_acceptsDummyCode() {
        ReflectionTestUtils.setField(service, "dummyMode", true);
        PhoneOtpVerification otp = pendingOtp(sha256(DUMMY_CODE), 0, LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findByUserIdAndUsedFalse(TEST_USER_ID)).thenReturn(Optional.of(otp));

        PhoneOtpService.VerifyResult result = service.verifyCode(TEST_USER_ID, DUMMY_CODE);

        assertThat(result.outcome()).isEqualTo(PhoneOtpService.Outcome.SUCCESS);
        assertThat(result.phoneNumber()).isEqualTo(TEST_PHONE);
    }

    // -----------------------------------------------------------------------
    // helpers
    // -----------------------------------------------------------------------

    private PhoneOtpVerification pendingOtp(String codeHash, int attempts, LocalDateTime expiresAt) {
        return PhoneOtpVerification.builder()
                .id(1L)
                .userId(TEST_USER_ID)
                .phoneNumber(TEST_PHONE)
                .codeHash(codeHash)
                .attempts(attempts)
                .used(false)
                .expiresAt(expiresAt)
                .build();
    }

    /** Compute SHA-256 hex exactly as the production code does. */
    private static String sha256(String input) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available in test JVM", e);
        }
    }
}
