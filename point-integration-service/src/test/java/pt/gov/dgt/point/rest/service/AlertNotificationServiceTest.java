package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import pt.gov.dgt.point.rest.dto.AlertNotificationDto;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.entity.UserAlert;
import pt.gov.dgt.point.rest.repository.AlertNotificationRepository;
import pt.gov.dgt.point.rest.repository.UserAlertRepository;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link AlertNotificationService}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AlertNotificationService Tests")
class AlertNotificationServiceTest {

    @Mock
    private AlertNotificationRepository alertNotificationRepository;

    @Mock
    private UserAlertRepository userAlertRepository;

    private AlertNotificationService alertNotificationService;

    private UserAlert testAlert;
    private final String userId = "user-uuid-123";
    private final String email = "user@example.com";
    private final String phone = "+351912345678";

    @BeforeEach
    void setUp() {
        alertNotificationService = new AlertNotificationService(alertNotificationRepository, userAlertRepository);

        testAlert = UserAlert.builder()
                .id(1L)
                .userId(userId)
                .alertType(UserAlert.AlertType.DATA_SERVICE_UPDATE)
                .name("Test Alert")
                .notificationChannels("EMAIL,SMS")
                .notificationEmail(email)
                .notificationPhone(phone)
                .isActive(true)
                .notificationFrequency(UserAlert.NotificationFrequency.IMMEDIATE)
                .triggerCount(0)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }

    @Nested
    @DisplayName("sendNotification")
    class SendNotificationTests {

        @Test
        @DisplayName("Should create notifications for each channel")
        void shouldCreateNotificationsForEachChannel() {
            // Given
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository, times(2)).save(captor.capture());

            List<AlertNotification> notifications = captor.getAllValues();
            assertThat(notifications).hasSize(2);
            assertThat(notifications.get(0).getChannel()).isEqualTo(AlertNotification.NotificationChannel.EMAIL);
            assertThat(notifications.get(1).getChannel()).isEqualTo(AlertNotification.NotificationChannel.SMS);
        }

        @Test
        @DisplayName("Should set EMAIL recipient to notification email")
        void shouldSetEmailRecipientToNotificationEmail() {
            // Given
            testAlert.setNotificationChannels("EMAIL");
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            assertThat(captor.getValue().getRecipientAddress()).isEqualTo(email);
        }

        @Test
        @DisplayName("Should set SMS recipient to notification phone")
        void shouldSetSmsRecipientToNotificationPhone() {
            // Given
            testAlert.setNotificationChannels("SMS");
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            assertThat(captor.getValue().getRecipientAddress()).isEqualTo(phone);
        }

        @Test
        @DisplayName("Should set SPNE recipient to notification email")
        void shouldSetSpneRecipientToNotificationEmail() {
            // Given
            testAlert.setNotificationChannels("SPNE");
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            assertThat(captor.getValue().getRecipientAddress()).isEqualTo(email);
        }

        @Test
        @DisplayName("Should set IN_APP recipient to userId")
        void shouldSetInAppRecipientToUserId() {
            // Given
            testAlert.setNotificationChannels("IN_APP");
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            assertThat(captor.getValue().getRecipientAddress()).isEqualTo(userId);
        }

        @Test
        @DisplayName("Should set notification status to PENDING")
        void shouldSetNotificationStatusToPending() {
            // Given
            testAlert.setNotificationChannels("EMAIL");
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            assertThat(captor.getValue().getStatus()).isEqualTo(AlertNotification.NotificationStatus.PENDING);
        }

        @Test
        @DisplayName("Should update alert trigger count and lastTriggeredAt")
        void shouldUpdateAlertTriggerCountAndLastTriggeredAt() {
            // Given
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then
            ArgumentCaptor<UserAlert> alertCaptor = ArgumentCaptor.forClass(UserAlert.class);
            verify(userAlertRepository).save(alertCaptor.capture());
            UserAlert savedAlert = alertCaptor.getValue();
            assertThat(savedAlert.getTriggerCount()).isEqualTo(1);
            assertThat(savedAlert.getLastTriggeredAt()).isNotNull();
        }

        @Test
        @DisplayName("Should skip invalid notification channels gracefully")
        void shouldSkipInvalidNotificationChannels() {
            // Given
            testAlert.setNotificationChannels("EMAIL,INVALID_CHANNEL");
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(1L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotification(testAlert, "Subject", "Content");

            // Then - only EMAIL should be saved, INVALID_CHANNEL should be skipped
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository, times(1)).save(captor.capture());
            assertThat(captor.getValue().getChannel()).isEqualTo(AlertNotification.NotificationChannel.EMAIL);
        }
    }

    @Nested
    @DisplayName("sendNotificationToChannel")
    class SendNotificationToChannelTests {

        @Test
        @DisplayName("Should send notification to specific channel")
        void shouldSendNotificationToSpecificChannel() {
            // Given
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(10L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotificationToChannel(
                    testAlert, AlertNotification.NotificationChannel.EMAIL, "Test Subject", "Test Content");

            // Then
            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            AlertNotification notification = captor.getValue();
            assertThat(notification.getAlertId()).isEqualTo(1L);
            assertThat(notification.getUserId()).isEqualTo(userId);
            assertThat(notification.getChannel()).isEqualTo(AlertNotification.NotificationChannel.EMAIL);
            assertThat(notification.getSubject()).isEqualTo("Test Subject");
            assertThat(notification.getContent()).isEqualTo("Test Content");
            assertThat(notification.getRecipientAddress()).isEqualTo(email);
            assertThat(notification.getStatus()).isEqualTo(AlertNotification.NotificationStatus.PENDING);
        }

        @Test
        @DisplayName("Should update trigger count once for sendNotificationToChannel")
        void shouldUpdateTriggerCountOnce() {
            // Given
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> {
                AlertNotification n = invocation.getArgument(0);
                n.setId(10L);
                return n;
            });
            when(userAlertRepository.save(any(UserAlert.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            alertNotificationService.sendNotificationToChannel(
                    testAlert, AlertNotification.NotificationChannel.SMS, "Subject", "Content");

            // Then
            ArgumentCaptor<UserAlert> alertCaptor = ArgumentCaptor.forClass(UserAlert.class);
            verify(userAlertRepository).save(alertCaptor.capture());
            assertThat(alertCaptor.getValue().getTriggerCount()).isEqualTo(1);
            assertThat(alertCaptor.getValue().getLastTriggeredAt()).isNotNull();
        }
    }

    @Nested
    @DisplayName("getUserNotifications")
    class GetUserNotificationsTests {

        @Test
        @DisplayName("Should return paginated notifications for user")
        void shouldReturnPaginatedNotificationsForUser() {
            // Given
            AlertNotification notification = AlertNotification.builder()
                    .id(1L)
                    .alertId(1L)
                    .userId(userId)
                    .channel(AlertNotification.NotificationChannel.EMAIL)
                    .subject("Test")
                    .content("Content")
                    .status(AlertNotification.NotificationStatus.SENT)
                    .createdAt(LocalDateTime.now())
                    .build();

            Pageable pageable = PageRequest.of(0, 10);
            Page<AlertNotification> notifPage = new PageImpl<>(List.of(notification), pageable, 1);
            when(alertNotificationRepository.findByUserId(userId, pageable)).thenReturn(notifPage);

            // When
            Page<AlertNotificationDto> result = alertNotificationService.getUserNotifications(userId, pageable);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).getUserId()).isEqualTo(userId);
        }

        @Test
        @DisplayName("Should return empty page when no notifications")
        void shouldReturnEmptyPageWhenNoNotifications() {
            // Given
            Pageable pageable = PageRequest.of(0, 10);
            Page<AlertNotification> emptyPage = new PageImpl<>(Collections.emptyList(), pageable, 0);
            when(alertNotificationRepository.findByUserId(userId, pageable)).thenReturn(emptyPage);

            // When
            Page<AlertNotificationDto> result = alertNotificationService.getUserNotifications(userId, pageable);

            // Then
            assertThat(result.getContent()).isEmpty();
        }
    }

    @Nested
    @DisplayName("getAlertNotifications")
    class GetAlertNotificationsTests {

        @Test
        @DisplayName("Should return paginated notifications for alert")
        void shouldReturnPaginatedNotificationsForAlert() {
            // Given
            AlertNotification notification = AlertNotification.builder()
                    .id(1L)
                    .alertId(1L)
                    .userId(userId)
                    .channel(AlertNotification.NotificationChannel.EMAIL)
                    .subject("Test")
                    .content("Content")
                    .status(AlertNotification.NotificationStatus.SENT)
                    .createdAt(LocalDateTime.now())
                    .build();

            Pageable pageable = PageRequest.of(0, 10);
            Page<AlertNotification> notifPage = new PageImpl<>(List.of(notification), pageable, 1);
            when(alertNotificationRepository.findByAlertId(1L, pageable)).thenReturn(notifPage);

            // When
            Page<AlertNotificationDto> result = alertNotificationService.getAlertNotifications(1L, pageable);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).getAlertId()).isEqualTo(1L);
        }
    }

    @Nested
    @DisplayName("retryFailedNotifications")
    class RetryFailedNotificationsTests {

        @Test
        @DisplayName("Should retry failed notifications")
        void shouldRetryFailedNotifications() {
            // Given
            AlertNotification failedNotif = AlertNotification.builder()
                    .id(1L)
                    .alertId(1L)
                    .userId(userId)
                    .channel(AlertNotification.NotificationChannel.EMAIL)
                    .subject("Test")
                    .content("Content")
                    .status(AlertNotification.NotificationStatus.FAILED)
                    .retryCount(0)
                    .createdAt(LocalDateTime.now())
                    .build();

            when(alertNotificationRepository.findFailedNotificationsForRetry(3)).thenReturn(List.of(failedNotif));
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            int result = alertNotificationService.retryFailedNotifications(3);

            // Then
            assertThat(result).isEqualTo(1);

            ArgumentCaptor<AlertNotification> captor = ArgumentCaptor.forClass(AlertNotification.class);
            verify(alertNotificationRepository).save(captor.capture());
            AlertNotification retried = captor.getValue();
            assertThat(retried.getStatus()).isEqualTo(AlertNotification.NotificationStatus.RETRYING);
            assertThat(retried.getRetryCount()).isEqualTo(1);
            assertThat(retried.getLastRetryAt()).isNotNull();
        }

        @Test
        @DisplayName("Should return zero when no failed notifications to retry")
        void shouldReturnZeroWhenNoFailedNotifications() {
            // Given
            when(alertNotificationRepository.findFailedNotificationsForRetry(3)).thenReturn(Collections.emptyList());

            // When
            int result = alertNotificationService.retryFailedNotifications(3);

            // Then
            assertThat(result).isEqualTo(0);
            verify(alertNotificationRepository, never()).save(any());
        }

        @Test
        @DisplayName("Should retry multiple failed notifications")
        void shouldRetryMultipleFailedNotifications() {
            // Given
            AlertNotification failedNotif1 = AlertNotification.builder()
                    .id(1L).retryCount(0).status(AlertNotification.NotificationStatus.FAILED).build();
            AlertNotification failedNotif2 = AlertNotification.builder()
                    .id(2L).retryCount(1).status(AlertNotification.NotificationStatus.FAILED).build();

            when(alertNotificationRepository.findFailedNotificationsForRetry(5))
                    .thenReturn(List.of(failedNotif1, failedNotif2));
            when(alertNotificationRepository.save(any(AlertNotification.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            int result = alertNotificationService.retryFailedNotifications(5);

            // Then
            assertThat(result).isEqualTo(2);
            verify(alertNotificationRepository, times(2)).save(any());
        }
    }
}